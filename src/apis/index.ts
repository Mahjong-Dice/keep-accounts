import Taro from "@tarojs/taro";
import request from "./request";
import { cloudUpdateProfile } from "./cloud";


export const createUser = async (code: string, userInfo: any) => {
  const data = await request<{ openid: string; room: any, token: string }>({
    url: `${process.env.TARO_APP_URL}/api/wechat/auth`,
    method: "POST",
    data: {
      code,
      userInfo
    }
  });

  console.log("createUser", data);

  return data;
}

// 使用 Taro.login 获取 code
export const login = async () => {
  return new Promise((resolve, reject) => {
    Taro.login({
      success: async function (res) {
        try {

          if (res.code) {
            const userInfo = Taro.getStorageSync("userInfo");

            const data = await request<{ openid: string; room: any, token: string }>({
              url: `${process.env.TARO_APP_URL}/api/wechat/auth-with-room`,
              method: "POST",
              data: {
                code: res.code,
                userInfo: userInfo
              }
            });

            if (data.token) {
              Taro.setStorageSync("token", data.token);
            }

            if (data.openid) {
              Taro.setStorageSync("openid", data.openid);
              resolve(data.openid);
            } else {
              reject(false);
            }
          } else {
            console.log("登录失败！" + res.errMsg);
            reject(false);
          }
        } catch (error) {
          console.log(error);
          reject(false);
        }
      },
    });
  });
};

/** 获取当前所在room
 * 
 * @param openid 
 * @returns 
 */
export const getRoom = async (openid: string) => {
  try {
    const room = await request({
      url: `${process.env.TARO_APP_URL}/api/rooms?openid=${openid}`,
      method: "GET",
    });
    // console.log("getRoom", room);
    return room;
  } catch (error) {
    throw error;
  }
};

/** 删除房间
 * 
 * @param roomId 
 * @returns 
 */
export const deleteRoom = async (roomId: string, openid: string) => {
  try {
    console.log("deleteRoom", roomId);
    const room = await request({
      url: `${process.env.TARO_APP_URL}/api/rooms/${roomId}`,
      method: "DELETE",
      data: {
        openid,
        roomId
      }
    });

    return room;
  } catch (error) {
    throw error;
  }
}

/** 加入房间
 * 
 * @param roomId 
 * @param openid 
 * @returns 
 */
export const joinRoom = async (roomId: number, openid: string) => {
  try {
    const room = await request({
      url: `${process.env.TARO_APP_URL}/api/join-room`,
      method: "POST",
      data: {
        roomId,
        openid
      }
    });

    return room;
  } catch (error) {
    throw error;
  }
}

/** 获取用户信息（优化版 - 专为首页登录设计）
 * 
 * @returns 
 */
export const getUserInfo = () => {
  return new Promise((resolve, reject) => {
    try {
      console.log('开始获取用户信息 - 优化版v5.0 (首页登录专用)');
      
      // 获取当前openid
      const openid = Taro.getStorageSync('openid');
      console.log('当前用户openid:', openid);
      
      // 使用 Taro API 获取用户信息，提示明确说明需要同步微信头像昵称
      Taro.getUserProfile({
        desc: '需要同步您的微信头像和昵称', // 更明确的提示文案
        lang: 'zh_CN',
        success: (res) => {
          console.log('获取用户信息成功 (wx.getUserProfile):', res.userInfo);
          
          // 构建完整的用户信息对象
          const completeUserInfo = {
            ...res.userInfo,
            name: res.userInfo.nickName,
            nickName: res.userInfo.nickName,
            avatarUrl: res.userInfo.avatarUrl || '',
            openid: openid || ''
          };
          
          console.log('处理后的完整用户信息:', JSON.stringify(completeUserInfo, null, 2));
          
          // 同步更新本地存储
          Taro.setStorageSync("userInfo", completeUserInfo);
          console.log('已更新本地存储的用户信息');
          
          // 显示明确的成功提示
          Taro.showToast({
            title: '信息同步成功',
            icon: 'success',
            duration: 2000
          });
          
          // 立即返回结果
          resolve(completeUserInfo);
          
          // 异步更新云端信息
          cloudUpdateProfile({
            name: res.userInfo.nickName,
            avatarUrl: res.userInfo.avatarUrl
          }).then(cloudResult => {
            console.log('自动更新云端用户信息成功:', cloudResult);
          }).catch(cloudError => {
            console.error('自动更新云端用户信息失败:', cloudError);
          });
        },
        fail: (err) => {
          console.error('获取用户信息失败 (wx.getUserProfile):', err);
          
          // 提供更明确的错误提示
          Taro.showModal({
            title: '授权失败',
            content: '需要您授权同步微信头像和昵称才能使用完整功能',
            showCancel: false
          });
          
          reject(new Error('未获得授权'));
        }
      });
    } catch (error) {
      console.error('getUserInfo整体执行错误:', error);
      
      Taro.showModal({
        title: '同步失败',
        content: '获取用户信息时发生错误，请重试',
        showCancel: false
      });
      
      reject(error);
    }
  });
};

/** 创建转账交易
 * 
 * @param senderOpenid 发送方的OpenID
 * @param receiverOpenid 接收方的OpenID
 * @param amount 转账金额（必须为正数）
 * @param description 可选的描述
 * @returns 
 */
export const createTransaction = async (
  senderOpenid: string, 
  receiverOpenid: string, 
  amount: number,
  description?: string
) => {
  try {
    const result = await request({
      url: `${process.env.TARO_APP_URL}/api/transactions`,
      method: "POST",
      data: {
        senderOpenid,
        receiverOpenid,
        amount,
        description
      }
    });
    
    return result;
  } catch (error) {
    throw error;
  }
};

/** 获取用户信息(数据库)
 * 
 * @param openid 
 * @returns 
 */
export const getUserInfoFromDB = async (openid: string) => {
  return await request({
    url: `${process.env.TARO_APP_URL}/api/users/${openid}`, 
    method: "GET",
  });
} 

/** 房主踢出成员
 * 
 * @param roomId 房间ID
 * @param kickedOpenid 被踢用户的openid
 * @param ownerOpenid 房主的openid
 * @returns 
 */
export const kickMember = async (roomId: number, kickedOpenid: string, ownerOpenid: string) => {
  try {
    // console.log("kickMember", roomId, kickedOpenid, ownerOpenid);
    const result = await request({
      url: `${process.env.TARO_APP_URL}/api/rooms/${roomId}/kick-member`,
      method: "POST",
      data: {
        kickedOpenid,
        ownerOpenid
      }
    });
    
    return result;
  } catch (error) {
    throw error;
  }
};

/** 获取房间交易历史记录
 * 
 * @param roomId 房间ID
 * @returns 交易历史列表
 */
export const getRoomTransactions = async (roomId: number) => {
  try {
    const result = await request({
      url: `${process.env.TARO_APP_URL}/api/rooms/${roomId}/transactions`,
      method: "GET"
    });
    
    return result;
  } catch (error) {
    console.error("获取交易记录失败:", error);
    throw error;
  }
};

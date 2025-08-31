import { Button, View, Text, Image } from "@tarojs/components";
import { FC, useState, useEffect } from "react";
import Taro from "@tarojs/taro";
import { cloudDeleteRoom, cloudGetProfile, cloudUpdateProfile } from "@/apis/cloud";
import "@/styles/css/profile.css";

interface IProfileProps { }

const Profile: FC<IProfileProps> = () => {
  const [userInfo, setUserInfo] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const loadUserInfo = async () => {
      try {
        // 先获取本地存储的用户信息
        const storedUserInfo = Taro.getStorageSync("userInfo");
        const openid = Taro.getStorageSync("openid");
        
        console.log('个人信息页加载 - 本地用户信息:', storedUserInfo);
        console.log('个人信息页加载 - openid:', openid);
        
        // 情况1：有完整的本地用户信息
        if (storedUserInfo && (storedUserInfo.name || storedUserInfo.nickName)) {
          console.log('使用本地完整用户信息:', storedUserInfo);
          setUserInfo(storedUserInfo);
          return; // 直接返回，不再进行云端检查
        }
        
        // 情况2：有openid但没有本地用户信息，尝试从云端获取
        if (openid) {
          console.log('本地无完整用户信息，尝试从云端获取');
          try {
            const result = await cloudGetProfile();
            console.log('cloudGetProfile 返回结果:', result);
            
            if (result && result.data && result.data.user && result.data.user.name) {
              const cloudUserInfo = {
                name: result.data.user.name,
                nickName: result.data.user.name,
                avatarUrl: result.data.user.avatarUrl || '',
                openid: openid
              };
              
              console.log('从云端获取用户信息成功:', cloudUserInfo);
              // 更新本地存储
              Taro.setStorageSync("userInfo", cloudUserInfo);
              setUserInfo(cloudUserInfo);
            } else {
              console.log('云端没有用户信息，设置默认值');
              // 设置有openid但没有其他信息的默认状态
              const defaultUserInfo = { openid, name: '微信用户', nickName: '微信用户' };
              setUserInfo(defaultUserInfo);
              
              // 保存到本地
              Taro.setStorageSync("userInfo", defaultUserInfo);
            }
          } catch (cloudError) {
            console.log('从云端获取用户信息失败:', cloudError);
            // 设置有openid但没有其他信息的默认状态
            const defaultUserInfo = { openid, name: '微信用户', nickName: '微信用户' };
            setUserInfo(defaultUserInfo);
            
            // 保存到本地
            Taro.setStorageSync("userInfo", defaultUserInfo);
          }
        } else {
          // 情况3：没有openid，说明是新用户
          console.log('无openid，设置空用户信息');
          setUserInfo(null);
        }
      } catch (error) {
        console.error('加载用户信息失败:', error);
        setUserInfo(null);
      }
    };
    
    loadUserInfo();
  }, []);

  // 主动同步微信信息 - 使用与首页相同的成功实现方式
  const syncWechatInfo = async () => {
    try {
      setIsSyncing(true);
      Taro.showLoading({ title: '同步中...' });
      
      // 使用原生API获取用户信息 - 修改为与首页相同的实现
      Taro.getUserProfile({
        desc: '用于完善用户资料',
        lang: 'zh_CN',
        success: async (res) => {
          console.log('原生API获取成功:', res.userInfo);
          
          // 获取当前openid
          const openid = Taro.getStorageSync('openid') || '';
          
          // 构建完整的用户信息对象 - 与首页实现保持一致
          const completeUserInfo = {
            ...res.userInfo,
            name: res.userInfo.nickName,
            nickName: res.userInfo.nickName,
            avatarUrl: res.userInfo.avatarUrl || '',
            openid: openid
          };
          
          console.log('处理后的完整用户信息:', JSON.stringify(completeUserInfo, null, 2));
          
          // 同步更新本地存储
          Taro.setStorageSync("userInfo", completeUserInfo);
          console.log('已更新本地存储的用户信息');
          
          // 立即更新页面状态
          setUserInfo(completeUserInfo);
          
          // 异步更新云端信息
          try {
            const cloudResult = await cloudUpdateProfile({
              name: res.userInfo.nickName,
              avatarUrl: res.userInfo.avatarUrl
            });
            console.log('自动更新云端用户信息成功:', cloudResult);
            
            // 重要：使用云端返回的信息再次更新本地信息，确保一致性
            if (cloudResult && cloudResult.updatedUserInfo) {
              Taro.setStorageSync("userInfo", cloudResult.updatedUserInfo);
              setUserInfo(cloudResult.updatedUserInfo);
              console.log('使用云端返回的信息更新本地存储:', cloudResult.updatedUserInfo);
            }
          } catch (cloudError) {
            console.error('自动更新云端用户信息失败，但不影响本地显示:', cloudError);
          }
          
          // 显示成功提示
          Taro.hideLoading();
          Taro.showToast({
            title: '同步成功',
            icon: 'success'
          });
          
          // 强制刷新页面以确保UI更新 - 延长等待时间确保云端更新完成
          setTimeout(() => {
            Taro.reLaunch({
              url: '/pages/profile/index'
            });
          }, 2000);
        },
        fail: (err) => {
          console.error('获取用户信息失败 (wx.getUserProfile):', err);
          Taro.hideLoading();
          
          // 尝试回退到本地存储的用户信息
          const storedUserInfo = Taro.getStorageSync("userInfo");
          if (storedUserInfo && (storedUserInfo.nickName || storedUserInfo.name)) {
            console.log('使用本地存储的用户信息作为回退:', storedUserInfo);
            setUserInfo(storedUserInfo);
            
            Taro.showModal({
              title: '同步失败',
              content: '无法获取微信头像昵称，使用已有信息',
              showCancel: false
            });
          } else {
            Taro.showModal({
              title: '同步失败',
              content: '无法获取微信头像昵称，请检查是否授权',
              showCancel: false
            });
          }
        }
      });
    } catch (error) {
      console.error('syncWechatInfo整体执行错误:', error);
      Taro.hideLoading();
      
      // 尝试回退到本地存储的用户信息
      try {
        const storedUserInfo = Taro.getStorageSync("userInfo");
        if (storedUserInfo && (storedUserInfo.nickName || storedUserInfo.name)) {
          console.log('发生异常，使用本地存储的用户信息作为回退:', storedUserInfo);
          setUserInfo(storedUserInfo);
          
          Taro.showToast({
            title: '使用已有信息',
            icon: 'none'
          });
          return;
        }
      } catch (e) {
        console.error('尝试获取本地用户信息也失败:', e);
      }
      
      Taro.showToast({
        title: '同步失败',
        icon: 'none'
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteRoom = async () => {
    try {
      const roomId = Taro.getStorageSync("roomId");
      
      // 使用云开发API退出房间
      await cloudDeleteRoom(roomId);
      
      // 清理本地存储
      clearStorage();
      
      // 返回首页
      Taro.reLaunch({
        url: "/pages/index/index",
      });
      
      Taro.showToast({
        title: "退出房间成功",
        icon: "success",
      });
    } catch (error) {
      console.error('退出房间失败:', error);
      Taro.showToast({
        title: "退出房间失败",
        icon: "none",
      });
    }
  }

  const clearStorage = () => {
    Taro.clearStorageSync();
  }

  return (
    <View className="profile-container">
      <View className="profile-header">
        <View className="avatar-section">
          <View className="avatar-container">
            {userInfo?.avatarUrl ? (
              <Image 
                className="user-avatar" 
                src={userInfo?.avatarUrl} 
                onError={() => {
                  console.error('头像加载失败:', userInfo?.avatarUrl);
                }}
              />
            ) : (
              <View className="avatar-placeholder">
                <Text className="avatar-text">
                  {(userInfo?.name || userInfo?.nickName || '用户').charAt(0)}
                </Text>
              </View>
            )}
          </View>
        </View>
        
        <View className="user-info-section">
          <Text className="user-name">
            {userInfo?.name || userInfo?.nickName || '未设置昵称'}
          </Text>
        </View>
      </View>
      
      <View className="room-actions">
        <Button 
          className="sync-wechat-button" 
          onClick={syncWechatInfo}
          disabled={isSyncing}
          loading={isSyncing}
        >
          同步微信信息
        </Button>
        
        <Button className="delete-room-button" onClick={handleDeleteRoom}>
          退出房间
        </Button>
      </View>
    </View>
  );
};

export default Profile;
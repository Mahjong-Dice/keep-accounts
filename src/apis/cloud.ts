import Taro from "@tarojs/taro";

// 云函数调用封装
const callCloudFunction = async (name: string, data: any = {}) => {
  try {
    if (process.env.TARO_ENV !== 'weapp') {
      // 非微信小程序环境，使用传统API
      throw new Error('当前环境不支持云开发');
    }

    console.log(`🔄 调用云函数: ${name}`, data);

    const result = await Taro.cloud.callFunction({
      name,
      data
    });

    console.log(`📦 云函数 ${name} 调用结果:`, result);

    if (result.result) {
      const resultData = result.result as any;
      
      // 对于 joinRoom 操作，直接返回完整结果
      if (name === 'joinRoom' || data.action === 'join') {
        return resultData;
      }
      
      if (resultData.success) {
        return resultData.data || resultData;
      } else {
        throw new Error(resultData.error || '云函数调用失败');
      }
    } else {
      throw new Error('云函数返回结果为空');
    }
  } catch (error) {
    console.error(`❌ 云函数 ${name} 调用失败:`, error);
    throw error;
  }
};

// 用户认证
export const cloudLogin = async (userInfo?: any) => {
  return await callCloudFunction('getUserInfo', { action: 'login', userInfo });
};

// 更新用户信息（优化版 - 参考首页成功实现）
export const cloudUpdateProfile = async (updateData: any) => {
  console.log('调用云函数更新用户信息 v7.0 (优化版):', updateData);
  
  try {
    // 调用云函数前验证数据
    if (!updateData) {
      throw new Error('更新数据不能为空');
    }
    
    // 确保至少有一个字段要更新
    const hasUpdateFields = updateData.name !== undefined || updateData.avatarUrl !== undefined;
    if (!hasUpdateFields) {
      throw new Error('至少需要提供一个要更新的字段');
    }
    
    // 获取当前用户信息
    const storedUserInfo = Taro.getStorageSync("userInfo") || {};
    const openid = Taro.getStorageSync("openid");
    
    // 调用云函数
    const result = await callCloudFunction('getUserInfo', { 
      action: 'updateProfile', 
      updateData 
    });
    
    console.log('云函数返回的用户信息结果:', result);
    
    // 如果更新成功，同步到本地存储
    if (result && (result.success !== false)) {
      // 从结果中提取用户数据
      const userData = result.data || result;
      
      // 构建更新后的用户信息 - 保持与之前相同的结构，但优先使用新值
      const updatedUserInfo = {
        ...storedUserInfo,
        // 优先使用传入的数据，其次是结果中的数据，最后是原有数据
        name: updateData.name !== undefined ? updateData.name : (userData.name || storedUserInfo.name || ''),
        nickName: updateData.name !== undefined ? updateData.name : (userData.name || storedUserInfo.nickName || ''),
        avatarUrl: updateData.avatarUrl !== undefined ? (updateData.avatarUrl || '') : (userData.avatarUrl || storedUserInfo.avatarUrl || ''),
        openid: storedUserInfo.openid || openid || (userData.openid || '')
      };
      
      console.log('准备更新本地存储的用户信息:', updatedUserInfo);
      
      // 更新本地存储
      Taro.setStorageSync("userInfo", updatedUserInfo);
      console.log('已更新本地存储的用户信息:', updatedUserInfo);
      
      // 确保 openid 在单独存储中也有
      if (updatedUserInfo.openid && !openid) {
        Taro.setStorageSync("openid", updatedUserInfo.openid);
        console.log('同步 openid 到单独存储');
      }
      
      // 返回包含更新后用户信息的结果
      return {
        ...result,
        updatedUserInfo: updatedUserInfo
      };
    }
    
    return result;
  } catch (error) {
    console.error('更新用户信息失败:', error);
    throw error;
  }
};

// 获取用户信息
export const cloudGetProfile = async () => {
  return await callCloudFunction('getUserInfo', { action: 'getProfile' });
};

// 创建房间
export const cloudCreateRoom = async (roomData: any) => {
  return await callCloudFunction('createRoom', { 
    action: 'create',
    roomData 
  });
};

// 加入房间 - 优化版本
export const cloudJoinRoom = async (roomId: string) => {
  console.log('调用加入房间API - 版本: v2.0, 参数:', roomId);
  try {
    // 基本参数验证
    if (!roomId) {
      throw new Error('房间参数不能为空');
    }
    
    // 确保参数格式正确
    const sanitizedRoomId = String(roomId || '').trim();
    console.log('处理后的房间ID:', sanitizedRoomId, '长度:', sanitizedRoomId.length);
    
    // 调用createRoom云函数的join操作
    const joinResult = await callCloudFunction('createRoom', { 
      action: 'join',
      roomId: sanitizedRoomId
    });
    
    console.log('云函数返回结果:', joinResult);
    
    // 处理成功情况
    if (joinResult && joinResult.success) {
      console.log('✅ 加入房间成功:', joinResult.message || '成功');
      return joinResult;
    }
    
    // 如果主要方法失败，尝试备选方案
    console.log('主方法失败，尝试备选方案');
    
    // 尝试使用独立的joinRoom云函数（作为备选方案）
    try {
      const fallbackResult = await callCloudFunction('joinRoom', { 
        roomCode: sanitizedRoomId
      });
      console.log('备选方案返回结果:', fallbackResult);
      return fallbackResult;
    } catch (fallbackError) {
      console.error('备选方案也失败:', fallbackError);
      
      // 两种方案都失败，尝试进一步诊断
      // 1. 检查房间是否存在
      try {
        const debugResult = await cloudDebugIOS({ roomId: sanitizedRoomId });
        console.log('诊断结果:', debugResult);
        
        // 返回可能的错误原因
        if (debugResult && !debugResult.success) {
          return {
            success: false,
            message: debugResult.error || '房间不存在或无法加入'
          };
        }
      } catch (diagnosticError) {
        console.error('诊断失败:', diagnosticError);
      }
      
      // 返回原始错误
      throw joinResult?.error ? new Error(joinResult.error) : fallbackError;
    }
  } catch (error) {
    console.error('加入房间API调用失败:', error);
    
    // 构建标准错误返回对象
    return {
      success: false,
      message: error.message || '加入房间失败',
      error: error
    };
  }
};

// 获取用户房间信息
export const cloudGetUserRoom = async () => {
  return await callCloudFunction('createRoom', { 
    action: 'getUserRoom'
  });
};

// 删除/退出房间
export const cloudDeleteRoom = async (roomId: string) => {
  return await callCloudFunction('createRoom', { 
    action: 'deleteRoom',
    roomId 
  });
};

// 踢出成员
export const cloudKickMember = async (roomId: string, targetOpenid: string) => {
  return await callCloudFunction('createRoom', {
    action: 'kickMember',
    roomId,
    targetOpenid
  });
};

// 创建转账
export const cloudCreateTransaction = async (
  receiverOpenid: string, 
  amount: number,
  description?: string
) => {
  return await callCloudFunction('createTransaction', { 
    receiverOpenid,
    amount,
    description 
  });
};

// 获取交易历史
export const cloudGetTransactions = async (roomId: string) => {
  try {
    if (process.env.TARO_ENV !== 'weapp') {
      throw new Error('当前环境不支持云开发');
    }

    const db = Taro.cloud.database();
    const result = await db.collection('transactions')
      .where({ roomId })
      .orderBy('createTime', 'desc')
      .limit(50)
      .get();

    return result.data;
  } catch (error) {
    console.error('获取交易历史失败:', error);
    throw error;
  }
};

// iOS设备扫码调试
export const cloudDebugIOS = async (params: any) => {
  console.log('调用iOS设备扫码调试云函数, 参数:', params);
  try {
    const result = await callCloudFunction('debugIOS', params);
    console.log('iOS设备扫码调试结果:', result);
    return result;
  } catch (error) {
    console.error('iOS设备扫码调试失败:', error);
    throw error;
  }
};

// 加入并获取房间信息的组合API
export const cloudJoinAndGetRoom = async (roomId: string) => {
  console.log('调用加入并获取房间信息API, 参数:', roomId);
  try {
    // 步骤1：先加入房间
    const joinResult = await cloudJoinRoom(roomId);
    console.log('加入房间结果:', joinResult);
    
    if (!joinResult || !joinResult.success) {
      throw new Error(joinResult?.message || '加入房间失败');
    }
    
    // 步骤2：短暂延迟，确保数据库更新
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // 步骤3：获取最新房间信息
    const roomInfo = await cloudGetUserRoom();
    console.log('获取房间信息结果:', roomInfo);
    
    return {
      ...joinResult,
      roomInfo
    };
  } catch (error) {
    console.error('加入并获取房间信息失败:', error);
    throw error;
  }
};

// 房间结算功能
export const cloudSettleRoom = async (roomId: string) => {
  console.log('调用房间结算API, 参数:', roomId);
  try {
    const result = await callCloudFunction('createRoom', {
      action: 'settleRoom',
      roomId
    });
    console.log('房间结算结果:', result);
    return result;
  } catch (error) {
    console.error('房间结算失败:', error);
    throw error;
  }
};

// 获取用户统计数据
export const cloudGetUserStats = async (roomId: string, targetOpenid?: string) => {
  console.log('调用用户统计API, 参数:', { roomId, targetOpenid });
  try {
    const result = await callCloudFunction('createRoom', {
      action: 'getUserStats',
      roomId,
      targetOpenid
    });
    console.log('用户统计结果:', result);
    return result;
  } catch (error) {
    console.error('获取用户统计失败:', error);
    throw error;
  }
};

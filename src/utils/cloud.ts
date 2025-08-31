import Taro from '@tarojs/taro'

// 定义云函数返回结果的类型
interface CloudFunctionResult {
  success?: boolean;
  message?: string;
  stats?: any[];
  [key: string]: any; // 允许其他属性
}

// 云函数调用封装
export const cloudGetUserStats = async (roomId: string, targetOpenid?: string): Promise<CloudFunctionResult> => {
  try {
    console.log('调用getUserStats云函数:', { roomId, targetOpenid })
    
    const result = await Taro.cloud.callFunction({
      name: 'getUserStats',
      data: {
        roomId,
        targetOpenid
      }
    })
    
    console.log('getUserStats云函数返回:', result)
    
    if (result.result) {
      return result.result as CloudFunctionResult
    } else {
      throw new Error('云函数返回数据格式错误')
    }
  } catch (error) {
    console.error('调用getUserStats云函数失败:', error)
    throw error
  }
}

// 获取交易历史
export const cloudGetTransactions = async (roomId: string, limit: number = 50) => {
  try {
    console.log('调用getTransactions云函数:', { roomId, limit })
    
    const result = await Taro.cloud.callFunction({
      name: 'getTransactions',
      data: {
        roomId,
        limit
      }
    })
    
    console.log('getTransactions云函数返回:', result)
    
    if (result.result) {
      return result.result
    } else {
      throw new Error('云函数返回数据格式错误')
    }
  } catch (error) {
    console.error('调用getTransactions云函数失败:', error)
    throw error
  }
}

// 其他云函数可以在这里添加
export const cloudCreateTransaction = async (data: any) => {
  try {
    const result = await Taro.cloud.callFunction({
      name: 'createTransaction',
      data
    })
    return result.result
  } catch (error) {
    console.error('调用createTransaction云函数失败:', error)
    throw error
  }
}

export const cloudGetUserRoom = async () => {
  try {
    const result = await Taro.cloud.callFunction({
      name: 'getUserRoom',
      data: {}
    })
    return result.result
  } catch (error) {
    console.error('调用getUserRoom云函数失败:', error)
    throw error
  }
}

export const cloudJoinRoom = async (roomId: string) => {
  try {
    const result = await Taro.cloud.callFunction({
      name: 'joinRoom',
      data: { roomId }
    })
    return result.result
  } catch (error) {
    console.error('调用joinRoom云函数失败:', error)
    throw error
  }
}

export const cloudCreateRoom = async (data: any) => {
  try {
    const result = await Taro.cloud.callFunction({
      name: 'createRoom',
      data
    })
    return result.result
  } catch (error) {
    console.error('调用createRoom云函数失败:', error)
    throw error
  }
}

export const cloudLogin = async () => {
  try {
    const result = await Taro.cloud.callFunction({
      name: 'login',
      data: {}
    })
    return result.result
  } catch (error) {
    console.error('调用login云函数失败:', error)
    throw error
  }
}

export const cloudUpdateProfile = async (data: any) => {
  try {
    const result = await Taro.cloud.callFunction({
      name: 'updateProfile',
      data
    })
    return result.result
  } catch (error) {
    console.error('调用updateProfile云函数失败:', error)
    throw error
  }
}

export const cloudGetProfile = async () => {
  try {
    const result = await Taro.cloud.callFunction({
      name: 'getProfile',
      data: {}
    })
    return result.result
  } catch (error) {
    console.error('调用getProfile云函数失败:', error)
    throw error
  }
}

export const cloudDeleteRoom = async (roomId: string) => {
  try {
    const result = await Taro.cloud.callFunction({
      name: 'deleteRoom',
      data: { roomId }
    })
    return result.result
  } catch (error) {
    console.error('调用deleteRoom云函数失败:', error)
    throw error
  }
}

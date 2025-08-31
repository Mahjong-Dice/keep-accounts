// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    console.log('测试云函数被调用，用户openid:', wxContext.OPENID)
    
    // 测试数据库连接
    const collections = await db.collection('users').get()
    
    return {
      success: true,
      message: '云函数运行正常',
      data: {
        openid: wxContext.OPENID,
        env: cloud.DYNAMIC_CURRENT_ENV,
        timestamp: new Date(),
        collectionsCount: collections.data.length
      }
    }
  } catch (error) {
    console.error('测试云函数失败:', error)
    return {
      success: false,
      error: error.message,
      details: error.toString()
    }
  }
}
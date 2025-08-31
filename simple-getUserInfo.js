// 简化版 getUserInfo 云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    const { userInfo } = event
    const userCollection = db.collection('users')
    
    // 查找或创建用户
    const userQuery = await userCollection.where({
      openid: wxContext.OPENID
    }).get()
    
    let user
    if (userQuery.data.length === 0) {
      // 创建新用户
      const createResult = await userCollection.add({
        data: {
          openid: wxContext.OPENID,
          name: userInfo?.nickName || '用户',
          avatarUrl: userInfo?.avatarUrl || '',
          createTime: db.serverDate()
        }
      })
      
      user = {
        _id: createResult._id,
        openid: wxContext.OPENID,
        name: userInfo?.nickName || '用户',
        avatarUrl: userInfo?.avatarUrl || ''
      }
    } else {
      user = userQuery.data[0]
    }
    
    return {
      success: true,
      data: {
        user,
        openid: wxContext.OPENID
      }
    }
    
  } catch (error) {
    return {
      success: false,
      error: error.message
    }
  }
}
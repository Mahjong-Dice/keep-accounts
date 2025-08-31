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
    // 删除用户相关的所有数据
    const openid = wxContext.OPENID
    
    // 删除用户在房间中的记录
    const rooms = await db.collection('rooms').where({
      'members.openid': openid
    }).get()
    
    for (let room of rooms.data) {
      if (room.ownerId === openid) {
        // 如果是房主，删除整个房间
        await db.collection('rooms').doc(room._id).remove()
      } else {
        // 如果是成员，从房间中移除
        const updatedMembers = room.members.filter(member => member.openid !== openid)
        await db.collection('rooms').doc(room._id).update({
          data: {
            members: updatedMembers
          }
        })
      }
    }
    
    // 删除用户相关的交易记录
    await db.collection('transactions').where({
      senderOpenid: openid
    }).remove()
    
    await db.collection('transactions').where({
      receiverOpenid: openid
    }).remove()
    
    return {
      success: true,
      message: '用户数据清理完成'
    }
    
  } catch (error) {
    console.error('清理数据失败:', error)
    return {
      success: false,
      error: error.message
    }
  }
}
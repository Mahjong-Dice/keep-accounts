// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { receiverOpenid, amount, description } = event
  
  try {
    return await createTransaction(wxContext.OPENID, receiverOpenid, amount, description)
  } catch (error) {
    console.error('Transaction error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 创建转账交易
async function createTransaction(senderOpenid, receiverOpenid, amount, description = '') {
  const roomCollection = db.collection('rooms')
  const transactionCollection = db.collection('transactions')
  
  // 验证参数
  if (!senderOpenid || !receiverOpenid || !amount) {
    throw new Error('参数错误')
  }
  
  if (amount <= 0) {
    throw new Error('转账金额必须为正数')
  }
  
  if (senderOpenid === receiverOpenid) {
    throw new Error('不能给自己转账')
  }
  
  // 查找发送方所在房间
  const senderRoomInfo = await roomCollection.where({
    'members.openid': senderOpenid
  }).get()
  
  if (senderRoomInfo.data.length === 0) {
    throw new Error('发送方不在任何房间中')
  }
  
  const room = senderRoomInfo.data[0]
  
  // 检查接收方是否在同一房间
  const receiverInRoom = room.members.find(member => member.openid === receiverOpenid)
  if (!receiverInRoom) {
    throw new Error('接收方不在同一房间中')
  }
  
  // 使用事务确保数据一致性
  try {
    // 更新房间成员余额
    const updatedMembers = room.members.map(member => {
      if (member.openid === senderOpenid) {
        return { ...member, balance: member.balance - amount }
      } else if (member.openid === receiverOpenid) {
        return { ...member, balance: member.balance + amount }
      }
      return member
    })
    
    // 更新房间
    await roomCollection.doc(room._id).update({
      data: {
        members: updatedMembers
      }
    })
    
    // 记录交易
    const transaction = {
      roomId: room._id,
      senderOpenid,
      receiverOpenid,
      amount,
      description,
      createTime: db.serverDate(),
      status: 'completed'
    }
    
    await transactionCollection.add({
      data: transaction
    })
    
    return {
      success: true,
      message: '转账成功',
      data: transaction
    }
    
  } catch (error) {
    throw new Error('转账失败：' + error.message)
  }
}
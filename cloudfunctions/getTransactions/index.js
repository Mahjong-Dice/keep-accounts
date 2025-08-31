// 获取交易历史的云函数
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

// 云函数入口函数
exports.main = async (event, context) => {
  console.log('getTransactions云函数调用，参数:', event);
  
  const { roomId, limit = 50 } = event;
  const { OPENID } = cloud.getWXContext();
  
  if (!roomId) {
    return {
      success: false,
      message: '缺少必要参数：roomId'
    };
  }
  
  try {
    // 获取房间信息，验证用户是否在房间中
    const roomResult = await db.collection('rooms').doc(roomId).get();
    const room = roomResult.data;
    
    if (!room) {
      return {
        success: false,
        message: '房间不存在'
      };
    }
    
    // 验证用户是否在房间中
    const isMember = room.members.some(member => (member.openid || member.id) === OPENID);
    if (!isMember) {
      return {
        success: false,
        message: '您不在该房间中'
      };
    }
    
    // 获取交易历史
    const transactionsResult = await db.collection('transactions')
      .where({ roomId })
      .orderBy('createTime', 'desc')
      .limit(limit)
      .get();
    
    // 获取用户信息映射，用于显示用户名
    const userMap = {};
    room.members.forEach(member => {
      userMap[member.openid || member.id] = {
        name: member.name || member.nickname || member.nickName || '用户',
        avatarUrl: member.avatarUrl
      };
    });
    
    // 丰富交易记录信息
    const transactions = transactionsResult.data.map(transaction => ({
      ...transaction,
      senderName: userMap[transaction.senderOpenid]?.name || '未知用户',
      receiverName: userMap[transaction.receiverOpenid]?.name || '未知用户',
      senderAvatar: userMap[transaction.senderOpenid]?.avatarUrl || '',
      receiverAvatar: userMap[transaction.receiverOpenid]?.avatarUrl || ''
    }));
    
    return {
      success: true,
      data: transactions
    };
  } catch (error) {
    console.error('获取交易历史失败:', error);
    return {
      success: false,
      message: '获取交易历史失败: ' + error.message
    };
  }
};
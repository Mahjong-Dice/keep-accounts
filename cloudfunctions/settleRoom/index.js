// 模拟房间结算的云函数实现
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

// 主函数
exports.main = async (event, context) => {
  console.log('settleRoom云函数调用，参数:', event);
  
  const { roomId } = event;
  const { OPENID, APPID } = cloud.getWXContext();
  
  if (!roomId) {
    return {
      success: false,
      message: '缺少必要参数：roomId'
    };
  }
  
  try {
    // 获取房间信息
    const roomResult = await db.collection('rooms').doc(roomId).get();
    const room = roomResult.data;
    
    if (!room) {
      return {
        success: false,
        message: '房间不存在'
      };
    }
    
    // 验证权限：只有房主可以结算
    if (room.ownerId !== OPENID) {
      return {
        success: false,
        message: '只有房主可以结算房间'
      };
    }
    
    // 计算结算方案
    const settlementResults = await calculateSettlement(room.members);
    
    // 标记房间为已结算状态
    await db.collection('rooms').doc(roomId).update({
      data: {
        isSettled: true,
        settlementResults,
        settledAt: db.serverDate()
      }
    });
    
    // 记录结算历史
    await db.collection('settlements').add({
      data: {
        roomId,
        roomName: room.name,
        members: room.members,
        results: settlementResults,
        settledBy: OPENID,
        settledAt: db.serverDate()
      }
    });
    
    // 清零所有成员积分
    const resetPromises = room.members.map(member => {
      return db.collection('users').where({
        openid: member.openid || member.id
      }).update({
        data: {
          balance: 0
        }
      });
    });
    
    await Promise.all(resetPromises);
    
    return {
      success: true,
      message: '房间结算成功',
      settlementResults
    };
  } catch (error) {
    console.error('房间结算失败:', error);
    return {
      success: false,
      message: '房间结算失败: ' + error.message
    };
  }
};

// 计算最优结算方案
async function calculateSettlement(members) {
  // 过滤掉余额为0的成员
  const relevantMembers = members.filter(m => m.balance !== 0);
  
  // 如果所有成员余额都是0，无需结算
  if (relevantMembers.length === 0) {
    return [];
  }
  
  // 划分为债务人（负余额）和债权人（正余额）
  const debtors = relevantMembers.filter(m => m.balance < 0)
    .map(m => ({
      openid: m.openid || m.id,
      name: m.name || m.nickname || m.nickName || '用户',
      amount: Math.abs(m.balance)  // 转为正数，表示欠款金额
    }))
    .sort((a, b) => b.amount - a.amount); // 从大到小排序
    
  const creditors = relevantMembers.filter(m => m.balance > 0)
    .map(m => ({
      openid: m.openid || m.id,
      name: m.name || m.nickname || m.nickName || '用户',
      amount: m.balance  // 正数，表示应收金额
    }))
    .sort((a, b) => b.amount - a.amount); // 从大到小排序
  
  // 结算结果
  const results = [];
  
  // 使用贪心算法进行最小转账次数的结算
  while (debtors.length > 0 && creditors.length > 0) {
    const debtor = debtors[0]; // 当前最大债务人
    const creditor = creditors[0]; // 当前最大债权人
    
    // 计算本次转账金额（取两者金额的较小值）
    const transferAmount = Math.min(debtor.amount, creditor.amount);
    
    // 记录转账
    results.push({
      from: debtor.openid,
      fromName: debtor.name,
      to: creditor.openid,
      toName: creditor.name,
      amount: transferAmount
    });
    
    // 更新债务和债权
    debtor.amount -= transferAmount;
    creditor.amount -= transferAmount;
    
    // 移除已结清的债务人或债权人
    if (debtor.amount < 0.01) {
      debtors.shift();
    }
    
    if (creditor.amount < 0.01) {
      creditors.shift();
    }
  }
  
  return results;
}
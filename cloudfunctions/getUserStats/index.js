// 获取用户统计数据的云函数
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

// 云函数入口函数
exports.main = async (event, context) => {
  console.log('getUserStats云函数调用，参数:', event);
  
  const { roomId } = event;
  const { OPENID } = cloud.getWXContext();
  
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
    
    // 获取交易历史用于统计计算
    const transactionsResult = await db.collection('transactions')
      .where({ roomId })
      .orderBy('createTime', 'asc')
      .get();
    
    const transactions = transactionsResult.data || [];
    
    // 计算每个用户的统计数据
    const userStats = calculateUserStats(room.members, transactions);
    
    return {
      success: true,
      stats: userStats
    };
  } catch (error) {
    console.error('获取用户统计数据失败:', error);
    return {
      success: false,
      message: '获取用户统计数据失败: ' + error.message
    };
  }
};

// 计算用户统计数据
function calculateUserStats(members, transactions) {
  // 初始化统计数据
  const stats = members.map(member => ({
    openid: member.openid || member.id,
    nickname: member.name || member.nickname || member.nickName || '用户',
    avatar: member.avatarUrl,
    totalGames: 0, // 参与的游戏局数
    winRate: 0, // 胜率
    maxWin: 0, // 最大单局赢分
    maxLoss: 0, // 最大单局输分
    totalWinnings: 0, // 总积分
    averageScore: 0, // 平均分
    bestStreak: 0, // 最佳连胜记录
    currentStreak: 0 // 当前连胜记录
  }));
  
  // 为每个用户创建查找映射
  const userMap = {};
  stats.forEach(stat => {
    userMap[stat.openid] = stat;
  });
  
  // 记录每个用户的游戏历史用于计算连胜
  const userGameHistory = {};
  stats.forEach(stat => {
    userGameHistory[stat.openid] = [];
  });
  
  // 遍历所有交易记录计算统计数据
  transactions.forEach(transaction => {
    const senderOpenid = transaction.senderOpenid;
    const receiverOpenid = transaction.receiverOpenid;
    const amount = transaction.amount;
    
    // 更新发送方数据
    if (userMap[senderOpenid]) {
      const senderStat = userMap[senderOpenid];
      senderStat.totalGames++;
      senderStat.totalWinnings -= amount;
      senderStat.maxLoss = Math.min(senderStat.maxLoss, -amount);
      
      // 记录游戏历史（负分表示输）
      userGameHistory[senderOpenid].push(-amount);
    }
    
    // 更新接收方数据
    if (userMap[receiverOpenid]) {
      const receiverStat = userMap[receiverOpenid];
      receiverStat.totalGames++;
      receiverStat.totalWinnings += amount;
      receiverStat.maxWin = Math.max(receiverStat.maxWin, amount);
      
      // 记录游戏历史（正分表示赢）
      userGameHistory[receiverOpenid].push(amount);
    }
  });
  
  // 计算胜率、平均分和连胜记录
  stats.forEach(stat => {
    if (stat.totalGames > 0) {
      // 计算胜率（赢的局数/总局数）
      const winCount = userGameHistory[stat.openid].filter(score => score > 0).length;
      stat.winRate = winCount / stat.totalGames;
      
      // 记录每局得分
      const scores = userGameHistory[stat.openid];
      
      // 计算平均分
      if (scores.length > 0) {
        const totalScore = scores.reduce((sum, score) => sum + score, 0);
        stat.averageScore = totalScore / scores.length;
      }
      
      // 计算连胜记录
      let currentStreak = 0;
      let bestStreak = 0;
      
      scores.forEach(score => {
        if (score > 0) {
          // 赢了，连胜+1
          currentStreak++;
          bestStreak = Math.max(bestStreak, currentStreak);
        } else {
          // 输了，连胜归零
          currentStreak = 0;
        }
      });
      
      stat.currentStreak = currentStreak;
      stat.bestStreak = bestStreak;
    }
  });
  
  // 按总积分排序
  stats.sort((a, b) => b.totalWinnings - a.totalWinnings);
  
  return stats;
}
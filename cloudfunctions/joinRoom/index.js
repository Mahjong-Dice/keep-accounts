// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { roomCode } = event

  console.log('🚀 joinRoom云函数启动 - 版本: v1.3 iOS兼容性增强版');
  console.log('请求参数:', event);
  console.log('用户openid:', wxContext.OPENID);
  
  try {
    // 确保roomCode是字符串并去除空格
    const sanitizedRoomCode = String(roomCode || '').trim();
    console.log('处理后的房间标识:', sanitizedRoomCode);
    console.log('房间标识类型:', typeof sanitizedRoomCode);
    console.log('房间标识长度:', sanitizedRoomCode.length);
    
    if (!sanitizedRoomCode) {
      console.error('房间标识为空');
      return {
        success: false,
        message: '房间标识不能为空'
      };
    }
    
    // 查找房间 - 多种方式查找，提高成功率
    let room = null;
    
    // 1. 先尝试作为inviteCode字段查找（新版推荐方式）
    console.log('1. 尝试通过inviteCode查找房间:', sanitizedRoomCode);
    let roomResult = await db.collection('rooms').where({
      inviteCode: sanitizedRoomCode
    }).get();
    
    if (roomResult.data.length > 0) {
      room = roomResult.data[0];
      console.log('✓ 通过inviteCode找到房间:', room.name);
    }
    
    // 2. 如果没找到，再尝试使用code字段查找（兼容旧数据）
    if (!room) {
      console.log('2. 尝试通过code查找房间:', sanitizedRoomCode);
      roomResult = await db.collection('rooms').where({
        code: sanitizedRoomCode
      }).get();
      
      if (roomResult.data.length > 0) {
        room = roomResult.data[0];
        console.log('✓ 通过code找到房间:', room.name);
      }
    }
    
    // 3. 最后尝试作为文档ID查找（用于直接ID访问）
    if (!room) {
      try {
        console.log('3. 尝试通过_id查找房间:', sanitizedRoomCode);
        const roomDoc = await db.collection('rooms').doc(sanitizedRoomCode).get();
        if (roomDoc.data) {
          room = roomDoc.data;
          console.log('✓ 通过_id找到房间:', room.name);
        }
      } catch (idError) {
        console.log('通过_id查找房间失败:', idError.message);
      }
    }

    // 检查是否找到房间
    if (!room) {
      console.error('❌ 找不到房间，详细信息:');
      console.error('  - 查询标识:', sanitizedRoomCode);
      console.error('  - 尝试查询字段: inviteCode, code, _id');
      
      // 查询示例房间，便于调试
      const allRooms = await db.collection('rooms').limit(3).get();
      if (allRooms.data.length > 0) {
        console.log('数据库中存在的房间示例:');
        allRooms.data.forEach((r, i) => {
          console.log(`  房间${i+1}: ID=${r._id}, inviteCode=${r.inviteCode || '无'}, code=${r.code || '无'}, 名称=${r.name}`);
        });
      } else {
        console.log('数据库中暂无房间记录');
      }
      
      return {
        success: false,
        message: '房间不存在或邀请码错误'
      };
    }

    // 检查用户是否已在该房间中
    console.log('检查用户是否已在房间中');
    const isInRoom = room.members && room.members.some(member => {
      const memberOpenId = member.openid || member.openId || (member.user && (member.user.openid || member.user.openId));
      return memberOpenId === wxContext.OPENID;
    });
    
    if (isInRoom) {
      console.log('用户已在该房间中');
      return {
        success: true,
        message: '您已在该房间中',
        data: {
          roomId: room._id,
          roomName: room.name,
          roomCode: room.inviteCode || room.code,
          alreadyInRoom: true
        }
      };
    }

    // 检查用户是否已在其他房间
    console.log('检查用户是否已在其他房间');
    const userRoomResult = await db.collection('users').where({
      openid: wxContext.OPENID
    }).get();

    if (userRoomResult.data.length > 0) {
      const userData = userRoomResult.data[0];
      if (userData.currentRoomId && userData.currentRoomId !== room._id) {
        // 用户在其他房间，先退出
        console.log('用户在其他房间，先退出:', userData.currentRoomId);
        await db.collection('users').doc(userData._id).update({
          data: {
            currentRoomId: null,
            updatedAt: new Date()
          }
        });
      }
    }

    // 加入房间
    console.log('执行加入房间操作');
    await db.collection('users').where({
      openid: wxContext.OPENID
    }).update({
      data: {
        currentRoomId: room._id,
        updatedAt: new Date()
      }
    });
    
    // 获取用户信息
    const userInfo = await db.collection('users').where({
      openid: wxContext.OPENID
    }).get();
    
    // 更新房间成员列表（如果成员字段存在）
    if (room.members && Array.isArray(room.members)) {
      console.log('更新房间成员列表');
      
      const newMember = {
        openid: wxContext.OPENID,
        name: userInfo.data[0]?.name || '新用户',
        avatarUrl: userInfo.data[0]?.avatarUrl || '',
        balance: 0,
        role: 'member'
      };
      
      await db.collection('rooms').doc(room._id).update({
        data: {
          members: db.command.push(newMember)
        }
      });
    }
    
    console.log('✅ 加入房间成功');
    return {
      success: true,
      message: '加入房间成功',
      data: {
        roomId: room._id,
        roomName: room.name,
        roomCode: room.inviteCode || room.code
      }
    };

  } catch (error) {
    console.error('加入房间失败:', error);
    return {
      success: false,
      message: '加入房间失败',
      error: error.message
    };
  }
}
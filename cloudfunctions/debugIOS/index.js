// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  // 🔧 版本标识 - 确认代码已部署 (v1.0 - iOS扫码调试专用版)
  console.log('🍎 iOS设备扫码调试云函数启动 - 版本: v1.0 iOS扫码调试专用版');
  console.log('=== 请求参数 ===');
  console.log('event:', JSON.stringify(event, null, 2));
  console.log('=== 微信上下文 ===');
  console.log('wxContext:', JSON.stringify(wxContext, null, 2));
  
  // 详细分析参数
  const { scene, roomId, roomCode, inviteCode } = event;
  console.log('=== 参数分析 ===');
  console.log('scene:', scene, '类型:', typeof scene);
  console.log('roomId:', roomId, '类型:', typeof roomId);
  console.log('roomCode:', roomCode, '类型:', typeof roomCode);
  console.log('inviteCode:', inviteCode, '类型:', typeof inviteCode);
  
  // 尝试各种方式解析房间码
  let roomIdentifier = null;
  let source = '';
  
  if (scene) {
    console.log('🔍 从scene参数解析');
    roomIdentifier = String(scene).trim();
    source = 'scene';
  } else if (roomId) {
    console.log('🔍 从roomId参数解析');
    roomIdentifier = String(roomId).trim();
    source = 'roomId';
  } else if (roomCode) {
    console.log('🔍 从roomCode参数解析');
    roomIdentifier = String(roomCode).trim();
    source = 'roomCode';
  } else if (inviteCode) {
    console.log('🔍 从inviteCode参数解析');
    roomIdentifier = String(inviteCode).trim();
    source = 'inviteCode';
  }
  
  console.log('初步解析结果:', { roomIdentifier, source });
  
  // iOS特殊处理
  if (roomIdentifier) {
    console.log('🍎 iOS特殊处理开始');
    const originalIdentifier = roomIdentifier;
    
    // 检查是否包含scene=前缀
    if (roomIdentifier.includes('scene=')) {
      const sceneMatch = roomIdentifier.match(/scene=([A-Za-z0-9]+)/);
      if (sceneMatch && sceneMatch[1]) {
        roomIdentifier = sceneMatch[1];
        console.log('  - iOS处理1：从scene参数中提取房间码:', roomIdentifier);
      }
    }
    
    // 检查是否包含其他URL参数
    if (roomIdentifier.includes('&') || roomIdentifier.includes('?')) {
      try {
        // 尝试从URL参数中提取scene或roomId
        const urlParams = new URLSearchParams(roomIdentifier);
        const sceneParam = urlParams.get('scene');
        const roomIdParam = urlParams.get('roomId');
        
        if (sceneParam) {
          roomIdentifier = sceneParam;
          console.log('  - iOS处理2：从URL参数中提取scene:', roomIdentifier);
        } else if (roomIdParam) {
          roomIdentifier = roomIdParam;
          console.log('  - iOS处理3：从URL参数中提取roomId:', roomIdentifier);
        }
      } catch (error) {
        console.log('  - URL参数解析失败:', error.message);
      }
    }
    
    // 清除可能的特殊字符
    roomIdentifier = roomIdentifier.replace(/[^A-Za-z0-9]/g, '');
    if (originalIdentifier !== roomIdentifier) {
      console.log('  - iOS处理4：清除特殊字符，原始:', originalIdentifier, '处理后:', roomIdentifier);
    }
    
    // iOS处理5：如果参数长度大于20，可能是一个完整的JSON或其他数据，尝试提取6位字符长度的部分
    if (roomIdentifier.length > 20) {
      const possibleRoomCode = roomIdentifier.substring(0, 6);
      console.log('  - iOS处理5：参数过长，尝试提取前6位:', possibleRoomCode);
      // 只有当提取的代码符合我们的房间码格式时才使用它
      if (/^[A-Za-z0-9]{6}$/.test(possibleRoomCode)) {
        roomIdentifier = possibleRoomCode;
      }
    }
    
    // iOS处理6：检查是否符合标准房间码格式（6位字母数字）
    if (!/^[A-Za-z0-9]{6}$/.test(roomIdentifier) && roomIdentifier.length > 6) {
      // 尝试在字符串中查找符合6位字母数字格式的部分
      const roomCodeMatch = roomIdentifier.match(/([A-Za-z0-9]{6})/);
      if (roomCodeMatch && roomCodeMatch[1]) {
        const extractedCode = roomCodeMatch[1];
        console.log('  - iOS处理6：从长字符串中提取疑似房间码:', extractedCode);
        roomIdentifier = extractedCode;
      }
    }
    
    console.log('🍎 iOS特殊处理完成，最终房间标识:', roomIdentifier);
  }
  
  // 验证房间标识
  if (!roomIdentifier || roomIdentifier.length < 4) {
    console.error('❌ 房间标识无效');
    return {
      success: false,
      error: '房间标识无效',
      debugInfo: {
        originalParams: event,
        processedIdentifier: roomIdentifier,
        source: source
      }
    };
  }
  
  console.log('✅ 最终处理后的房间标识:', roomIdentifier);
  
  // 尝试查找房间
  console.log('🔍 开始查找房间');
  let room = null;
  let roomDocId = null;
  
  // 1. 先尝试作为inviteCode字段查找（新版推荐方式）
  console.log('1. 尝试通过inviteCode查找房间:', roomIdentifier);
  let roomResult = await db.collection('rooms').where({
    inviteCode: roomIdentifier
  }).get();
  
  if (roomResult.data.length > 0) {
    room = roomResult.data[0];
    roomDocId = room._id;
    console.log('✓ 通过inviteCode找到房间:', room.name);
  }
  
  // 2. 如果没找到，再尝试使用code字段查找（兼容旧数据）
  if (!room) {
    console.log('2. 尝试通过code查找房间:', roomIdentifier);
    roomResult = await db.collection('rooms').where({
      code: roomIdentifier
    }).get();
    
    if (roomResult.data.length > 0) {
      room = roomResult.data[0];
      roomDocId = room._id;
      console.log('✓ 通过code找到房间:', room.name);
    }
  }
  
  // 3. 最后尝试作为文档ID查找（用于直接ID访问）
  if (!room) {
    try {
      console.log('3. 尝试通过_id查找房间:', roomIdentifier);
      const roomDoc = await db.collection('rooms').doc(roomIdentifier).get();
      if (roomDoc.data) {
        room = roomDoc.data;
        roomDocId = roomIdentifier;
        console.log('✓ 通过_id找到房间:', room.name);
      }
    } catch (idError) {
      console.log('通过_id查找房间失败:', idError.message);
    }
  }
  
  // 检查是否找到房间
  if (!room) {
    console.error('❌ 找不到房间');
    
    // 查询示例房间，便于调试
    const allRooms = await db.collection('rooms').limit(5).get();
    console.log('数据库中现有房间:');
    if (allRooms.data.length > 0) {
      allRooms.data.forEach((r, i) => {
        console.log(`  房间${i+1}: ID=${r._id}, inviteCode=${r.inviteCode || '无'}, code=${r.code || '无'}, 名称=${r.name}`);
      });
    } else {
      console.log('  数据库中暂无房间记录');
    }
    
    return {
      success: false,
      error: '找不到房间',
      debugInfo: {
        roomIdentifier: roomIdentifier,
        searchAttempts: ['inviteCode', 'code', '_id'],
        databaseRooms: allRooms.data.map(r => ({
          id: r._id,
          inviteCode: r.inviteCode,
          code: r.code,
          name: r.name
        }))
      }
    };
  }
  
  console.log('✅ 房间查找成功');
  
  // 返回调试信息
  return {
    success: true,
    message: '调试成功',
    debugInfo: {
      originalParams: event,
      processedIdentifier: roomIdentifier,
      source: source,
      foundRoom: {
        id: room._id,
        name: room.name,
        inviteCode: room.inviteCode,
        code: room.code
      }
    }
  };
}
// 云函数入口文件
const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

// 微信小程序配置（从环境变量或配置中获取）
const WECHAT_APPID = 'wx96e379a5571a4b3d' // 从project.config.json获取的appid
// 🔧 替代方案：直接在代码中配置Secret（临时方案）
// 请将YOUR_SECRET_HERE替换为您从微信公众平台获取的AppSecret
const WECHAT_SECRET = process.env.WECHAT_SECRET || 'a0e6469cfcbfc69c304166a1da61fc77' // 已配置真实Secret

// 检查配置
const hasWechatConfig = WECHAT_APPID && WECHAT_SECRET
console.log('=== 微信配置检查 ===')
console.log('APPID 配置:', WECHAT_APPID ? '✓' : '✗')
console.log('SECRET 配置:', WECHAT_SECRET ? '✓' : '✗')
console.log('=====================')

if (!hasWechatConfig) {
  console.warn('⚠️  微信配置不完整，将使用备用方案（装饰性分享界面）')
  console.warn('请在云开发控制台的环境变量中设置 WECHAT_SECRET')
}

// 获取微信access_token
async function getAccessToken() {
  try {
    console.log('🔑 开始获取access_token...');
    console.log('APPID:', WECHAT_APPID);
    console.log('SECRET前4位:', WECHAT_SECRET.substring(0, 4) + '****');
    
    const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${WECHAT_APPID}&secret=${WECHAT_SECRET}`
    const response = await axios.get(url)
    
    console.log('access_token API响应:', response.data);
    
    if (response.data.errcode) {
      console.error('❌ 获取access_token失败:', response.data);
      if (response.data.errcode === 40013) {
        console.error('🚨 错误代码40013: AppID无效，可能是小程序未认证或Secret错误');
        console.error('💡 认证问题: 请检查小程序是否已通过微信认证审核');
      } else if (response.data.errcode === 40001) {
        console.error('🚨 错误代码40001: AppSecret错误或小程序未认证');
        console.error('💡 认证问题: 若Secret正确，可能是小程序认证问题');
      } else if (response.data.errcode === 40164) {
        console.error('🚨 错误代码40164: 小程序未发布或未通过认证');
        console.error('💡 认证问题: 小程序需要发布并通过认证后才能使用API');
      } else if (response.data.errcode === 61024) {
        console.error('🚨 错误码61024: 小程序码生成权限不足');
        console.error('💡 认证问题: 小程序码生成需要已认证的小程序');
      }
      throw new Error(`获取access_token失败: ${response.data.errmsg} (errcode: ${response.data.errcode})`);
    }
    
    console.log('✅ access_token获取成功');
    return response.data.access_token
  } catch (error) {
    console.error('❌ 获取access_token异常:', error.message);
    console.error('完整错误信息:', error);
    throw error
  }
}

// 生成真实的小程序码
async function generateWxaCode(scene, page = 'pages/room/index') {
  try {
    // 检查配置
    if (!hasWechatConfig) {
      console.log('⚠️  缺少微信配置，跳过小程序码生成')
      return null
    }
    
    console.log('📄 开始生成小程序码');
    console.log('  - scene参数:', scene);
    console.log('  - page路径:', page);
    console.log('  - 环境版本: trial (体验版 - 避免开发版过期)');
    console.log('  - 宽度: 430px');
    
    const accessToken = await getAccessToken()
    console.log('✓ 获取到access_token:', accessToken?.substring(0, 10) + '...')
    
    // API请求参数
    const requestData = {
      scene: scene,
      page: page, // 使用传入的页面路径
      width: 430,
      check_path: false, // 不检查页面是否存在，避免开发环境问题
      env_version: 'trial' // 修正：使用体验版，避免开发版过期问题
    };
    
    console.log('🔄 调用微信API，请求参数:', requestData);
    
    // 调用微信API生成小程序码
    const response = await axios.post(
      `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${accessToken}`,
      requestData,
      {
        responseType: 'arraybuffer'
      }
    )
    
    console.log('📦 API响应状态:', response.status);
    console.log('📦 响应头信息:', response.headers);
    console.log('📦 数据大小:', response.data?.byteLength, '字节');
    
    if (response.headers['content-type'].includes('application/json')) {
      // 如果返回的是JSON，说明有错误
      const errorText = Buffer.from(response.data).toString('utf8')
      console.error('❌ 生成小程序码失败（JSON响应）:', errorText)
      
      try {
        const errorObj = JSON.parse(errorText);
        if (errorObj.errcode) {
          console.error('🚫 API错误码:', errorObj.errcode, '错误信息:', errorObj.errmsg);
        }
      } catch (parseError) {
        console.error('❌ 无法解析错误响应:', parseError.message);
      }
      
      return null
    }
    
    // 将二进制数据转换为base64
    const base64Image = Buffer.from(response.data).toString('base64')
    const dataUrl = `data:image/png;base64,${base64Image}`
    
    console.log('✅ 小程序码生成成功!');
    console.log('  - 原始数据大小:', response.data.byteLength, '字节');
    console.log('  - Base64编码后长度:', base64Image.length, '字符');
    console.log('  - DataURL前50字符:', dataUrl.substring(0, 50) + '...');
    console.log('  - 可以被微信扫码识别: 是');
    
    return dataUrl
    
  } catch (error) {
    console.error('❌ 生成小程序码异常:', error.message)
    console.error('完整错误对象:', error);
    
    if (error.response) {
      console.error('❌ HTTP响应错误:', {
        status: error.response.status,
        statusText: error.response.statusText,
        headers: error.response.headers,
        data: error.response.data?.toString?.()
      });
    } else if (error.request) {
      console.error('❌ 网络请求错误:', error.request);
    } else {
      console.error('❌ 其他错误:', error.message);
    }
    
    // 如果生成失败，返回null，让前端显示备用方案
    return null
  }
}

// 测试微信配置
async function testWechatConfig() {
  try {
    console.log('🧪 开始测试微信配置...');
    
    // 检查配置
    const configCheck = {
      hasAppId: !!WECHAT_APPID,
      hasSecret: !!WECHAT_SECRET,
      appId: WECHAT_APPID,
      secretPrefix: WECHAT_SECRET ? WECHAT_SECRET.substring(0, 8) + '****' : null
    };
    
    console.log('🔍 配置检查结果:', configCheck);
    
    if (!hasWechatConfig) {
      return {
        success: false,
        error: '微信配置不完整',
        details: configCheck,
        message: '请检查 WECHAT_APPID 和 WECHAT_SECRET 配置'
      };
    }
    
    // 测试 access_token 获取
    try {
      const accessToken = await getAccessToken();
      console.log('✅ access_token 获取成功');
      
      return {
        success: true,
        message: '微信配置正常，可以生成小程序码',
        details: {
          ...configCheck,
          accessTokenOk: true,
          accessTokenPrefix: accessToken.substring(0, 10) + '****'
        }
      };
      
    } catch (tokenError) {
      console.error('❌ access_token 获取失败:', tokenError.message);
      
      return {
        success: false,
        error: 'access_token 获取失败',
        details: {
          ...configCheck,
          accessTokenOk: false,
          tokenError: tokenError.message
        },
        message: '微信 API 调用失败，请检查小程序认证状态和 Secret 配置'
      };
    }
    
  } catch (error) {
    console.error('❌ 测试微信配置异常:', error);
    
    return {
      success: false,
      error: '测试异常',
      details: {
        errorMessage: error.message,
        errorStack: error.stack
      },
      message: '配置测试过程中发生异常'
    };
  }
}

// 云函数入口函数
exports.main = async (event, context) => {
  // 🔧 版本标识 - 确认代码已部署 (v9.5 - iOS扫码终极修复版)
  console.log('🚀 createRoom云函数启动 - 版本: v9.5 iOS扫码终极修复版');
  console.log('请求参数:', event);
  
  const wxContext = cloud.getWXContext()
  const { action, roomData, roomId, targetOpenid } = event
  
  try {
    switch (action) {
      case 'create':
        return await createRoom(wxContext.OPENID, roomData)
      case 'join':
        return await joinRoom(wxContext.OPENID, roomId)
      case 'getUserRoom':
        return await getUserRoom(wxContext.OPENID)
      case 'deleteRoom':
        return await deleteRoom(wxContext.OPENID, roomId)
      case 'kickMember':
        return await kickMember(wxContext.OPENID, roomId, targetOpenid)
      case 'testConfig':
        return await testWechatConfig()
      case 'settleRoom':
        return await settleRoom(wxContext.OPENID, roomId)
      case 'getUserStats':
        return await getUserStats(wxContext.OPENID, roomId, targetOpenid)
      default:
        throw new Error('Invalid action')
    }
  } catch (error) {
    console.error('Room operation error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 创建房间
async function createRoom(openid, roomData) {
  const roomCollection = db.collection('rooms')
  const userCollection = db.collection('users')
  
  console.log('开始创建房间，用户openid:', openid, '房间数据:', roomData);
  
  try {
    // 检查用户是否已在其他房间，如果在则先退出
    const existingRoom = await roomCollection.where({
      'members.openid': openid
    }).get()
    
    console.log('查询到的现有房间数量:', existingRoom.data.length);
    
    if (existingRoom.data.length > 0) {
      console.log('用户已在房间中，准备退出原房间');
      
      // 处理所有用户参与的房间
      for (let i = 0; i < existingRoom.data.length; i++) {
        const oldRoom = existingRoom.data[i];
        console.log('处理房间:', oldRoom._id, '房主:', oldRoom.ownerId);
        
        if (oldRoom.ownerId === openid) {
          // 如果是房主，删除整个房间
          console.log('用户是房主，删除整个房间');
          await roomCollection.doc(oldRoom._id).remove();
        } else {
          // 如果是成员，从房间中移除
          console.log('用户是成员，从房间中移除');
          const updatedMembers = oldRoom.members.filter(member => member.openid !== openid);
          await roomCollection.doc(oldRoom._id).update({
            data: {
              members: updatedMembers
            }
          });
        }
      }
      
      console.log('已成功退出所有原房间');
    }
  } catch (exitError) {
    console.error('退出原房间时发生错误:', exitError);
    // 继续创建新房间，不因为退出失败而阻止创建
  }
  
  // 获取用户信息
  console.log('获取用户信息, openid:', openid);
  const userInfo = await userCollection.where({ openid }).get()
  console.log('用户信息查询结果:', userInfo.data.length);
  
  if (userInfo.data.length === 0) {
    console.error('用户不存在，openid:', openid);
    throw new Error('用户不存在，请先登录')
  }
  
  const user = userInfo.data[0]
  console.log('获取到用户信息:', user.name);
  
  // 生成6位短房间码
  function generateShortRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 排除易混淆字符 I,O,0,1
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
  
  // 生成房间邀请码
  const inviteCode = generateShortRoomCode();
  console.log('生成邀请码:', inviteCode);
  
  // 生成真实的微信小程序码
  console.log('📄 开始生成小程序码...')
  console.log('  - 邀请码:', inviteCode);
  console.log('  - 目标页面: pages/room/index');
  console.log('  - 微信配置状态:', hasWechatConfig);
  
  let qrCodeUrl = null
  let qrCodeData = null
  
  try {
    console.log('🔄 尝试生成真实小程序码...');
    const wxaCodeDataUrl = await generateWxaCode(inviteCode, 'pages/room/index')
    
    console.log('📄 小程序码生成结果检查:');
    console.log('  - 返回值类型:', typeof wxaCodeDataUrl);
    console.log('  - 返回值为空:', !wxaCodeDataUrl);
    
    if (wxaCodeDataUrl) {
      console.log('  - 数据类型:', wxaCodeDataUrl.startsWith('data:image/png;base64,') ? '真实小程序码' : '非标准格式');
      console.log('  - 数据长度:', wxaCodeDataUrl.length);
      console.log('  - 数据前缀:', wxaCodeDataUrl.substring(0, 50));
      
      qrCodeUrl = wxaCodeDataUrl // 真实的小程序码base64数据
      qrCodeData = JSON.stringify({
        type: 'miniprogram_code',
        roomId: inviteCode,
        path: `pages/room/index?scene=${inviteCode}`,
        scene: inviteCode,
        generated: true,
        timestamp: new Date().toISOString()
      })
      console.log('✅ 小程序码生成成功，使用真实小程序码')
    } else {
      console.log('⚠️ 小程序码生成返回 null，使用备用方案');
      // 如果生成失败，使用备用方案
      qrCodeUrl = `miniprogram_qr_${inviteCode}`
      qrCodeData = JSON.stringify({
        type: 'miniprogram',
        roomId: inviteCode,
        path: `pages/room/index?scene=${inviteCode}`,
        scene: inviteCode,
        generated: false,
        fallback_reason: '小程序码API调用失败',
        timestamp: new Date().toISOString()
      })
      console.log('⚠️  小程序码生成失败，使用备用方案（装饰性分享界面）')
    }
  } catch (error) {
    console.error('❌ 小程序码生成异常:', error.message)
    console.error('完整错误信息:', error);
    
    // 如果出错，使用备用方案
    qrCodeUrl = `miniprogram_qr_${inviteCode}`
    qrCodeData = JSON.stringify({
      type: 'miniprogram',
      roomId: inviteCode,
      path: `pages/room/index?scene=${inviteCode}`,
      scene: inviteCode,
      generated: false,
      error_reason: error.message,
      timestamp: new Date().toISOString()
    })
    console.log('❌ 小程序码生成异常，使用备用方案');
  }
  
  // 创建房间
  const room = {
    name: roomData.name || '傻子记账',
    ownerId: openid,
    inviteCode,
    // 小程序码相关信息，用于分享和扫码
    qrCodeUrl: qrCodeUrl, // 可能是真实的base64数据或标识符
    qrCodeData: qrCodeData,
    miniProgramPath: `pages/room/index?scene=${inviteCode}`,
    members: [{
      openid,
      name: user.name,
      avatarUrl: user.avatarUrl,
      balance: 0,
      role: 'owner'
    }],
    createTime: db.serverDate(),
    status: 'active'
  }
  
  console.log('准备创建房间:', room.name);
  const result = await roomCollection.add({
    data: room
  })
  
  console.log('房间创建成功，房间ID:', result._id);
  
  return {
    success: true,
    data: {
      roomId: result._id,
      room: { ...room, _id: result._id }
    }
  }
}

// 加入房间
async function joinRoom(openid, roomIdOrInviteCode) {
  const roomCollection = db.collection('rooms')
  const userCollection = db.collection('users')
  
  console.log('🎨 开始加入房间流程 - 版本: v9.5 iOS扫码终极修复版');
  console.log('  - 用户openid:', openid);
  console.log('  - 房间标识:', roomIdOrInviteCode);
  console.log('  - 当前时间:', new Date().toISOString());
  console.log('  - 数据库环境:', process.env.TCB_ENV || 'unknown');
  
  // 确保参数为字符串并去除空格
  const sanitizedRoomId = String(roomIdOrInviteCode || '').trim();
  console.log('  - 处理后房间标识:', sanitizedRoomId);
  console.log('  - 标识类型:', typeof sanitizedRoomId);
  console.log('  - 标识长度:', sanitizedRoomId.length);
  
  // 参数基本验证
  if (!sanitizedRoomId) {
    console.error('❗️ 房间标识为空');
    throw new Error('房间标识不能为空');
  }
  
  let room = null;
  let roomDocId = null;
  
  // 尝试多种方式查找房间
  
  // 1. 先尝试作为inviteCode字段查找（新版推荐方式）
  console.log('1. 尝试通过inviteCode查找房间:', sanitizedRoomId);
  let roomResult = await roomCollection.where({
    inviteCode: sanitizedRoomId
  }).get();
  
  if (roomResult.data.length > 0) {
    room = roomResult.data[0];
    roomDocId = room._id;
    console.log('✓ 通过inviteCode找到房间:', room.name);
  }
  
  // 2. 如果没找到，再尝试使用code字段查找（兼容旧数据）
  if (!room) {
    console.log('2. 尝试通过code查找房间:', sanitizedRoomId);
    roomResult = await roomCollection.where({
      code: sanitizedRoomId
    }).get();
    
    if (roomResult.data.length > 0) {
      room = roomResult.data[0];
      roomDocId = sanitizedRoomId;
      console.log('✓ 通过code找到房间:', room.name);
    }
  }
  
  // 3. 最后尝试作为文档ID查找（用于直接ID访问）
  if (!room) {
    try {
      console.log('3. 尝试通过_id查找房间:', sanitizedRoomId);
      const roomDoc = await roomCollection.doc(sanitizedRoomId).get();
      if (roomDoc.data) {
        room = roomDoc.data;
        roomDocId = sanitizedRoomId;
        console.log('✓ 通过_id找到房间:', room.name);
      }
    } catch (idError) {
      console.log('通过_id查找房间失败:', idError.message);
    }
  }
  
  // 检查是否找到房间
  if (!room) {
    console.error('❌ 找不到房间，详细信息:');
    console.error('  - 查询标识:', sanitizedRoomId);
    console.error('  - 尝试查询字段: inviteCode, code, _id');
    
    // 查询示例房间，便于调试
    const allRooms = await roomCollection.limit(3).get();
    if (allRooms.data.length > 0) {
      console.log('数据库中存在的房间示例:');
      allRooms.data.forEach((r, i) => {
        console.log(`  房间${i+1}: ID=${r._id}, inviteCode=${r.inviteCode || '无'}, code=${r.code || '无'}, 名称=${r.name}`);
      });
    } else {
      console.log('数据库中暂无房间记录');
    }
    
    throw new Error('房间不存在或邀请码错误');
  }
  
  // 检查用户是否已在房间中
  const isInRoom = room.members.some(member => member.openid === openid);
  if (isInRoom) {
    console.log('⚠️ 用户已在房间中');
    return {
      success: true,
      message: '您已在该房间中',
      alreadyInRoom: true
    };
  }
  
  // 获取用户信息
  console.log('👤 获取用户信息:', openid);
  const userInfo = await userCollection.where({ openid }).get();
  if (userInfo.data.length === 0) {
    console.error('❌ 用户不存在:', openid);
    throw new Error('用户不存在，请先登录');
  }
  
  const user = userInfo.data[0];
  console.log('✓ 获取到用户信息:', user.name);
  
  // 添加成员到房间
  console.log('📄 添加成员到房间:', roomDocId);
  await roomCollection.doc(roomDocId).update({
    data: {
      members: _.push({
        openid,
        name: user.name,
        avatarUrl: user.avatarUrl,
        balance: 0,
        role: 'member'
      })
    }
  });
  
  console.log('✅ 加入房间成功!');
  
  return {
    success: true,
    message: '加入房间成功',
    roomName: room.name,
    roomId: roomDocId
  };
}

// 获取用户房间信息
async function getUserRoom(openid) {
  const roomCollection = db.collection('rooms')
  
  const roomInfo = await roomCollection.where({
    'members.openid': openid
  }).get()
  
  if (roomInfo.data.length === 0) {
    return {
      success: true,
      data: {
        isInRoom: false
      }
    }
  }
  
  return {
    success: true,
    data: {
      isInRoom: true,
      room: roomInfo.data[0]
    }
  }
}

// 删除/退出房间
async function deleteRoom(openid, roomId) {
  const roomCollection = db.collection('rooms')
  
  const roomInfo = await roomCollection.doc(roomId).get()
  if (!roomInfo.data) {
    throw new Error('房间不存在')
  }
  
  const room = roomInfo.data
  
  if (room.ownerId === openid) {
    // 房主删除房间
    await roomCollection.doc(roomId).remove()
    return {
      success: true,
      message: '房间已解散'
    }
  } else {
    // 成员退出房间
    const updatedMembers = room.members.filter(member => member.openid !== openid)
    await roomCollection.doc(roomId).update({
      data: {
        members: updatedMembers
      }
    })
    return {
      success: true,
      message: '退出房间成功'
    }
  }
}

// 测试微信配置和认证状态
async function testWechatConfig() {
  console.log('🧪 开始测试微信配置和认证状态...');
  
  try {
    // 检查基础配置
    if (!WECHAT_APPID || !WECHAT_SECRET) {
      return {
        success: false,
        error: '微信配置不完整，缺少APPID或SECRET',
        type: 'config_missing'
      }
    }
    
    console.log('✓ 基础配置检查通过');
    
    // 尝试获取access_token来验证认证状态
    try {
      const accessToken = await getAccessToken();
      
      if (accessToken) {
        console.log('✓ access_token获取成功，小程序认证状态正常');
        return {
          success: true,
          message: '微信配置正常，小程序认证状态正常',
          authStatus: {
            verified: true,
            accessToken: accessToken.substring(0, 10) + '...',
            canGenerateQRCode: true
          }
        }
      } else {
        return {
          success: false,
          error: '无法获取access_token，但未抛出异常',
          type: 'token_failed'
        }
      }
      
    } catch (error) {
      console.error('❌ access_token获取失败:', error.message);
      
      // 分析错误类型
      let errorCode = null;
      let isAuthIssue = false;
      
      if (error.message.includes('40013')) {
        errorCode = 40013;
        isAuthIssue = true;
      } else if (error.message.includes('40001')) {
        errorCode = 40001;
        isAuthIssue = true;
      } else if (error.message.includes('40164')) {
        errorCode = 40164;
        isAuthIssue = true;
      } else if (error.message.includes('61024')) {
        errorCode = 61024;
        isAuthIssue = true;
      }
      
      return {
        success: false,
        error: error.message,
        errorCode: errorCode,
        type: isAuthIssue ? 'auth_issue' : 'api_error',
        authStatus: {
          verified: false,
          needsCertification: isAuthIssue,
          canGenerateQRCode: false
        },
        suggestion: isAuthIssue ? 
          '小程序可能还在认证中，请等待微信认证审核完成后再试' : 
          '请检查网络连接和配置是否正确'
      }
    }
    
  } catch (error) {
    console.error('❌ 配置测试异常:', error.message);
    return {
      success: false,
      error: error.message,
      type: 'test_error'
    }
  }
}

// 踢出成员
async function kickMember(operatorOpenid, roomId, targetOpenid) {
  const roomCollection = db.collection('rooms')
  
  const roomInfo = await roomCollection.doc(roomId).get()
  if (!roomInfo.data) {
    throw new Error('房间不存在')
  }
  
  const room = roomInfo.data
  
  // 检查操作者是否为房主
  if (room.ownerId !== operatorOpenid) {
    throw new Error('只有房主可以踢出成员')
  }
  
  // 检查目标用户是否在房间中
  const targetMember = room.members.find(member => member.openid === targetOpenid)
  if (!targetMember) {
    throw new Error('目标用户不在房间中')
  }
  
  // 不能踢出房主自己
  if (targetOpenid === room.ownerId) {
    throw new Error('不能踢出房主')
  }
  
  // 从房间成员列表中移除目标用户
  const updatedMembers = room.members.filter(member => member.openid !== targetOpenid)
  await roomCollection.doc(roomId).update({
    data: {
      members: updatedMembers
    }
  })
  
  return {
    success: true,
    message: '成员已被踢出'
  }
}

// 房间结算功能
async function settleRoom(operatorOpenid, roomId) {
  console.log('开始房间结算，操作者:', operatorOpenid, '房间ID:', roomId);
  
  if (!roomId) {
    throw new Error('缺少必要参数：roomId');
  }
  
  try {
    // 获取房间信息
    const roomResult = await db.collection('rooms').doc(roomId).get();
    const room = roomResult.data;
    
    if (!room) {
      throw new Error('房间不存在');
    }
    
    // 验证权限：只有房主可以结算
    if (room.ownerId !== operatorOpenid) {
      throw new Error('只有房主可以结算房间');
    }
    
    // 检查房间是否已经结算过
    if (room.isSettled) {
      throw new Error('房间已经结算过了');
    }
    
    // 计算结算方案
    const settlementResults = calculateSettlement(room.members);
    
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
        settledBy: operatorOpenid,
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
    throw new Error('房间结算失败: ' + error.message);
  }
}

// 计算最优结算方案
function calculateSettlement(members) {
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

// 获取用户统计数据
async function getUserStats(operatorOpenid, roomId, targetOpenid) {
  console.log('获取用户统计数据，操作者:', operatorOpenid, '房间ID:', roomId, '目标用户:', targetOpenid);
  
  if (!roomId) {
    throw new Error('缺少必要参数：roomId');
  }
  
  try {
    // 获取房间信息
    const roomResult = await db.collection('rooms').doc(roomId).get();
    const room = roomResult.data;
    
    if (!room) {
      throw new Error('房间不存在');
    }
    
    // 验证用户是否在房间中
    const isMember = room.members.some(member => (member.openid || member.id) === operatorOpenid);
    if (!isMember) {
      throw new Error('您不在该房间中');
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
    throw new Error('获取用户统计数据失败: ' + error.message);
  }
}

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

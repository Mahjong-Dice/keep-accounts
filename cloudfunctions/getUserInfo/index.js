// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV // 使用当前云环境
})

const db = cloud.database()

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    // 获取用户信息
  const { action = 'login', userInfo, updateData } = event
    
    // 根据action处理不同操作
    switch (action) {
      case 'login':
        return await handleLogin(wxContext.OPENID, userInfo)
      case 'updateProfile':
        return await handleUpdateProfile(wxContext.OPENID, updateData)
      case 'getProfile':
        return await handleGetProfile(wxContext.OPENID)
      default:
        throw new Error('Invalid action')
    }
    
  } catch (error) {
    console.error('getUserInfo error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 处理用户登录
async function handleLogin(openid, userInfo) {
  console.log('用户登录 - 版本: v3.0 (增强稳定性版)', { openid });
  console.log('传入的用户信息:', userInfo);
  
  const userCollection = db.collection('users')
  
  // 先查找用户是否存在
  const userQuery = await userCollection.where({
    openid: openid
  }).get()
  
  let user
  
  if (userQuery.data.length === 0) {
    // 用户不存在，创建新用户
    console.log('用户不存在，创建新用户');
    
    try {
      const createData = {
        openid: openid,
        name: (userInfo?.nickName || userInfo?.name || '微信用户'),
        avatarUrl: userInfo?.avatarUrl || '',
        createTime: db.serverDate()
      };
      
      const createResult = await userCollection.add({
        data: createData
      });
      
      user = {
        _id: createResult._id,
        ...createData,
        createTime: new Date()
      };
      
      console.log('创建新用户成功:', user);
    } catch (createError) {
      console.error('创建用户失败:', createError);
      throw new Error('创建用户失败: ' + createError.message);
    }
  } else {
    // 用户已存在，更新信息
    user = userQuery.data[0];
    console.log('找到现有用户:', user);
    
    // 只有在提供了用户信息时才更新
    if (userInfo && (userInfo.nickName || userInfo.name || userInfo.avatarUrl)) {
      try {
        const updateData = {
          updateTime: db.serverDate()
        };
        
        // 只在有值的情况下更新相应字段
        if (userInfo.nickName || userInfo.name) {
          updateData.name = userInfo.nickName || userInfo.name;
        }
        
        if (userInfo.avatarUrl !== undefined) {
          updateData.avatarUrl = userInfo.avatarUrl || '';
        }
        
        console.log('准备更新用户信息:', updateData);
        
        await userCollection.doc(user._id).update({
          data: updateData
        });
        
        // 更新本地对象以反映变化
        if (updateData.name) user.name = updateData.name;
        if (updateData.avatarUrl !== undefined) user.avatarUrl = updateData.avatarUrl;
        
        console.log('更新用户信息成功');
      } catch (updateError) {
        console.error('更新用户信息失败，但继续使用现有信息:', updateError);
        // 更新失败不应阻止登录，继续使用现有信息
      }
    } else {
      console.log('没有提供新的用户信息，跳过更新');
    }
  }
  
  return {
    success: true,
    data: {
      user,
      openid: openid
    }
  }
}

// 处理更新用户信息（优化版 - 解决头像昵称同步问题）
async function handleUpdateProfile(openid, updateData) {
  console.log('🔄 开始更新用户信息 v5.0 (优化版):', { openid, updateData });
  const userCollection = db.collection('users')
  
  try {
    // 查找用户
    const userQuery = await userCollection.where({
      openid: openid
    }).get()
    
    if (userQuery.data.length === 0) {
      console.error('⚠️ 用户不存在:', openid);
      // 如果用户不存在，创建一个新用户
      try {
        const newUser = {
          openid: openid,
          name: updateData.name || '微信用户',
          avatarUrl: updateData.avatarUrl || '',
          createTime: db.serverDate()
        };
        
        const createResult = await userCollection.add({
          data: newUser
        });
        
        console.log('创建新用户成功:', { id: createResult._id, ...newUser });
        
        return {
          success: true,
          data: {
            _id: createResult._id,
            ...newUser,
            createTime: new Date()
          }
        };
      } catch (createError) {
        console.error('创建新用户失败:', createError);
        throw new Error('用户不存在且创建失败')
      }
    }
    
    const user = userQuery.data[0]
    console.log('📝 找到用户:', user);
    
    // 更新用户信息
    const updateFields = {
      updateTime: db.serverDate()
    }
    
    // 确保处理每个字段并记录详细日志
    if (updateData.name !== undefined) {
      console.log('更新name字段:', updateData.name);
      updateFields.name = updateData.name;
    }
    
    if (updateData.avatarUrl !== undefined) {
      console.log('更新avatarUrl字段:', updateData.avatarUrl);
      updateFields.avatarUrl = updateData.avatarUrl || '';
    }
    
    console.log('📝 准备更新的字段:', JSON.stringify(updateFields, null, 2));
    
    // 只有当有更新字段时才执行更新操作
    if (Object.keys(updateFields).length > 1) { // 大于1是因为updateTime总是会被添加
      console.log('执行数据库更新操作...');
      await userCollection.doc(user._id).update({
        data: updateFields
      })
      
      // 重新获取更新后的用户信息
      const updatedUserQuery = await userCollection.doc(user._id).get();
      const updatedUser = updatedUserQuery.data;
      
      console.log('✅ 用户信息更新成功:', updatedUser);
      
      return {
        success: true,
        data: updatedUser
      }
    } else {
      console.log('ℹ️ 没有需要更新的字段，返回原始用户信息');
      return {
        success: true,
        data: user
      }
    }
  } catch (error) {
    console.error('❌ 更新用户信息时发生错误:', error);
    throw error;
  }
}

// 处理获取用户信息
async function handleGetProfile(openid) {
  console.log('获取用户信息 - 版本: v3.0 (增强版)', { openid });
  const userCollection = db.collection('users')
  
  // 查找用户
  const userQuery = await userCollection.where({
    openid: openid
  }).get()
  
  if (userQuery.data.length === 0) {
    console.log('用户不存在，尝试创建默认用户');
    
    // 创建默认用户
    try {
      const defaultUser = {
        openid: openid,
        name: '微信用户',
        avatarUrl: '',
        createTime: db.serverDate()
      };
      
      const createResult = await userCollection.add({
        data: defaultUser
      });
      
      console.log('创建默认用户成功:', { id: createResult._id, ...defaultUser });
      
      return {
        success: true,
        data: {
          user: {
            _id: createResult._id,
            ...defaultUser,
            createTime: new Date()
          }
        }
      };
    } catch (createError) {
      console.error('创建默认用户失败:', createError);
      throw new Error('用户不存在且创建失败')
    }
  }
  
  const userData = userQuery.data[0];
  console.log('获取到的用户信息:', userData);
  
  return {
    success: true,
    data: {
      user: userData
    }
  }
}
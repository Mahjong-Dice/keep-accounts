import React, { useState } from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { cloudGetProfile } from '@/apis/cloud';

const UserStatusDebug = () => {
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [testResult, setTestResult] = useState<string>('');

  // 复制checkUserInfoStatus函数进行测试
  const testCheckUserInfoStatus = async () => {
    // 先检查本地存储
    const openid = Taro.getStorageSync("openid");
    const userInfo = Taro.getStorageSync("userInfo");
    
    // 🔧 修复：检查userInfo中的openid
    const effectiveOpenid = openid || (userInfo && userInfo.openid);
    
    const debugData = {
      原始openid: openid,
      原始userInfo: userInfo,
      有效openid: effectiveOpenid,
      检查结果: {
        hasOpenid: !!effectiveOpenid,
        hasUserInfo: !!userInfo,
        hasNickName: !!(userInfo && (userInfo.nickName || userInfo.name)),
      }
    };

    console.log('=== 用户状态调试信息 ===');
    console.log('本地存储 openid:', openid);
    console.log('本地存储 userInfo:', userInfo);
    console.log('有效 openid (含userInfo中的):', effectiveOpenid);
    
    setDebugInfo(debugData);

    // 情况1：已有完整的用户信息，直接返回
    if (effectiveOpenid && userInfo && (userInfo.nickName || userInfo.name)) {
      console.log('✅ 用户信息完整，直接使用:', userInfo);
      setTestResult('✅ 老用户 - 有完整信息，应该直接创建房间，无需授权');
      return { hasUserInfo: true, userInfo };
    }
    
    // 情况2：有openid但没有完整的用户信息，说明是老用户
    if (effectiveOpenid && (!userInfo || (!userInfo.nickName && !userInfo.name))) {
      console.log('🔄 检测到老用户（有openid但缺少用户信息），尝试从云端获取');
      setTestResult('🔄 老用户 - 信息不完整，会尝试从云端恢复');
      return { hasUserInfo: false, isOldUser: true };
    }
    
    // 情况3：没有openid，说明是新用户，需要授权
    console.log('👤 检测到新用户（无openid），需要获取授权');
    setTestResult('👤 新用户 - 需要微信授权登录');
    return { hasUserInfo: false, isOldUser: false };
  };

  // 模拟老用户完整信息
  const simulateOldUserComplete = () => {
    const mockUserInfo = {
      nickName: '测试老用户',
      name: '测试老用户',
      avatarUrl: 'https://example.com/avatar.jpg',
      openid: 'mock_openid_12345'
    };
    
    Taro.setStorageSync('userInfo', mockUserInfo);
    // 故意不设置独立的openid，模拟您的情况
    Taro.removeStorageSync('openid');
    
    Taro.showToast({
      title: '已模拟老用户状态',
      icon: 'success'
    });
  };

  // 模拟新用户
  const simulateNewUser = () => {
    Taro.clearStorageSync();
    Taro.showToast({
      title: '已清除存储，模拟新用户',
      icon: 'success'
    });
  };

  // 查看当前存储状态
  const checkCurrentStorage = () => {
    const openid = Taro.getStorageSync("openid");
    const userInfo = Taro.getStorageSync("userInfo");
    
    const currentStatus = {
      openid存储: openid || '无',
      userInfo存储: userInfo || '无',
      userInfo中的openid: userInfo?.openid || '无'
    };

    Taro.showModal({
      title: '当前存储状态',
      content: JSON.stringify(currentStatus, null, 2),
      showCancel: false
    });
  };

  return (
    <View style={{
      padding: '40rpx',
      minHeight: '100vh',
      backgroundColor: '#f5f5f5'
    }}>
      <View style={{
        backgroundColor: 'white',
        borderRadius: '16rpx',
        padding: '40rpx',
        marginBottom: '30rpx'
      }}>
        <Text style={{
          fontSize: '36rpx',
          fontWeight: 'bold',
          color: '#333',
          marginBottom: '20rpx',
          display: 'block'
        }}>🔍 用户状态检查调试工具</Text>
        
        <Text style={{
          fontSize: '28rpx',
          color: '#666',
          lineHeight: '1.5',
          marginBottom: '40rpx',
          display: 'block'
        }}>
          用于调试老用户创建房间需要授权的问题
        </Text>
        
        <View style={{ marginBottom: '20rpx' }}>
          <Button 
            type="primary" 
            onClick={checkCurrentStorage}
            style={{ marginBottom: '15rpx' }}
          >
            📊 查看当前存储状态
          </Button>
        </View>
        
        <View style={{ marginBottom: '20rpx' }}>
          <Button 
            type="default" 
            onClick={testCheckUserInfoStatus}
            style={{ marginBottom: '15rpx' }}
          >
            🧪 测试用户状态检查逻辑
          </Button>
        </View>
        
        <View style={{ marginBottom: '20rpx' }}>
          <Button 
            type="warn" 
            onClick={simulateOldUserComplete}
            style={{ marginBottom: '15rpx' }}
          >
            👨‍💼 模拟老用户状态（您的情况）
          </Button>
        </View>
        
        <View style={{ marginBottom: '20rpx' }}>
          <Button 
            type="default" 
            onClick={simulateNewUser}
            style={{ marginBottom: '15rpx' }}
          >
            👤 模拟新用户状态
          </Button>
        </View>
      </View>

      {debugInfo && (
        <View style={{
          backgroundColor: 'white',
          borderRadius: '16rpx',
          padding: '40rpx',
          marginBottom: '30rpx'
        }}>
          <Text style={{
            fontSize: '32rpx',
            fontWeight: 'bold',
            color: '#333',
            marginBottom: '20rpx',
            display: 'block'
          }}>📋 调试信息</Text>
          
          <View style={{ marginBottom: '20rpx' }}>
            <Text style={{ fontSize: '28rpx', color: '#666' }}>
              原始 openid: {debugInfo.原始openid || '无'}
            </Text>
          </View>
          
          <View style={{ marginBottom: '20rpx' }}>
            <Text style={{ fontSize: '28rpx', color: '#666' }}>
              userInfo 中的 openid: {debugInfo.原始userInfo?.openid || '无'}
            </Text>
          </View>
          
          <View style={{ marginBottom: '20rpx' }}>
            <Text style={{ fontSize: '28rpx', color: '#666' }}>
              有效 openid: {debugInfo.有效openid || '无'}
            </Text>
          </View>
          
          <View style={{ marginBottom: '20rpx' }}>
            <Text style={{ fontSize: '28rpx', color: '#666' }}>
              hasOpenid: {debugInfo.检查结果.hasOpenid ? '✅' : '❌'}
            </Text>
          </View>
          
          <View style={{ marginBottom: '20rpx' }}>
            <Text style={{ fontSize: '28rpx', color: '#666' }}>
              hasUserInfo: {debugInfo.检查结果.hasUserInfo ? '✅' : '❌'}
            </Text>
          </View>
          
          <View style={{ marginBottom: '20rpx' }}>
            <Text style={{ fontSize: '28rpx', color: '#666' }}>
              hasNickName: {debugInfo.检查结果.hasNickName ? '✅' : '❌'}
            </Text>
          </View>
        </View>
      )}

      {testResult && (
        <View style={{
          backgroundColor: '#d4edda',
          border: '1px solid #c3e6cb',
          borderRadius: '16rpx',
          padding: '40rpx',
          marginBottom: '30rpx'
        }}>
          <Text style={{
            fontSize: '32rpx',
            fontWeight: 'bold',
            color: '#155724',
            marginBottom: '20rpx',
            display: 'block'
          }}>🎯 测试结果</Text>
          
          <Text style={{
            fontSize: '28rpx',
            color: '#155724',
            lineHeight: '1.5'
          }}>
            {testResult}
          </Text>
        </View>
      )}

      <View style={{
        backgroundColor: '#fff3cd',
        border: '1px solid #ffeaa7',
        borderRadius: '16rpx',
        padding: '30rpx'
      }}>
        <Text style={{
          fontSize: '24rpx',
          color: '#856404',
          lineHeight: '1.4'
        }}>
          💡 使用方法：{'\n'}
          1. 点击"查看当前存储状态"了解数据结构{'\n'}
          2. 点击"测试用户状态检查逻辑"验证修复效果{'\n'}
          3. 如果显示"老用户-有完整信息"，说明修复生效{'\n'}
          4. 返回首页测试创建房间，应该不再需要授权
        </Text>
      </View>
    </View>
  );
};

export default UserStatusDebug;
// 新版首页 - 包含用户登录区域
import { useState, useEffect } from "react";
import { View, Button, Text, Image } from "@tarojs/components";
import Taro from "@tarojs/taro";
import "./test-login.css";

// 定义用户信息类型
interface UserInfo {
  name?: string;
  nickName?: string;
  openid?: string;
  avatarUrl?: string;
  gender?: keyof Taro.UserInfo.Gender;
  country?: string;
  province?: string;
  city?: string;
  language?: keyof Taro.UserInfo.Language;
}

const TestLogin = () => {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // 组件加载时检查登录状态
  useEffect(() => {
    checkLoginStatus();
  }, []);

  // 检查登录状态
  const checkLoginStatus = () => {
    try {
      const storedUserInfo = Taro.getStorageSync("userInfo");
      console.log('检查本地用户信息:', storedUserInfo);
      
      if (storedUserInfo && (storedUserInfo.name || storedUserInfo.nickName)) {
        setUserInfo(storedUserInfo);
        setIsLoggedIn(true);
      }
    } catch (error) {
      console.error('检查登录状态失败:', error);
    }
  };

  // 处理用户登录
  const handleLogin = () => {
    setIsLoading(true);
    Taro.showLoading({ title: '登录中...' });
    
    // 使用Taro.getUserProfile替代直接使用wx.getUserProfile
    Taro.getUserProfile({
      desc: '需要同步您的微信头像和昵称',
      success: (res) => {
        console.log('获取用户信息成功:', res.userInfo);
        
        // 处理用户信息
        const openid = Taro.getStorageSync('openid');
        const userInfoData = {
          ...res.userInfo,
          name: res.userInfo.nickName,
          nickName: res.userInfo.nickName,
          openid: openid || ''
        };
        
        // 保存到本地
        Taro.setStorageSync("userInfo", userInfoData);
        
        // 更新状态
        setUserInfo(userInfoData);
        setIsLoggedIn(true);
        
        Taro.showToast({
          title: '登录成功',
          icon: 'success'
        });
      },
      fail: (err) => {
        console.error('获取用户信息失败:', err);
        Taro.showToast({
          title: '登录失败',
          icon: 'none'
        });
      },
      complete: () => {
        setIsLoading(false);
        Taro.hideLoading();
      }
    });
  };

  // 创建房间
  const handleCreateRoom = () => {
    if (!isLoggedIn) {
      Taro.showModal({
        title: '提示',
        content: '请先登录后再创建房间',
        showCancel: false
      });
      return;
    }
    
    Taro.showToast({
      title: '创建房间功能已启用',
      icon: 'success'
    });
  };

  // 加入房间
  const handleJoinRoom = () => {
    if (!isLoggedIn) {
      Taro.showModal({
        title: '提示',
        content: '请先登录后再加入房间',
        showCancel: false
      });
      return;
    }
    
    Taro.showToast({
      title: '加入房间功能已启用',
      icon: 'success'
    });
  };

  return (
    <View className="test-container">
      <View className="test-header">
        <Text className="test-title">用户登录测试</Text>
        <Text className="test-subtitle">先登录才能使用功能</Text>
      </View>
      
      {/* 用户区域 */}
      <View className="user-area">
        {isLoggedIn && userInfo ? (
          <>
            <View className="user-avatar">
              {userInfo.avatarUrl ? (
                <Image className="user-avatar-image" src={userInfo.avatarUrl} />
              ) : (
                <View className="user-avatar-placeholder">
                  {((userInfo.name || userInfo.nickName) || '用户').charAt(0)}
                </View>
              )}
            </View>
            <Text className="user-name">{userInfo.name || userInfo.nickName || '微信用户'}</Text>
          </>
        ) : (
          <>
            <View className="user-avatar">
              <View className="user-avatar-placeholder">游</View>
            </View>
            <Text className="user-name">游客</Text>
            <Button 
              className="login-button" 
              onClick={handleLogin}
              loading={isLoading}
              disabled={isLoading}
            >
              微信登录
            </Button>
          </>
        )}
      </View>
      
      {/* 功能区域 */}
      <View className="button-group">
        <Button 
          className="button" 
          onClick={handleCreateRoom}
          disabled={!isLoggedIn}
        >
          创建房间
        </Button>
        <Button 
          className="button button-join" 
          onClick={handleJoinRoom}
          disabled={!isLoggedIn}
        >
          加入房间
        </Button>
      </View>
    </View>
  );
};

export default TestLogin;
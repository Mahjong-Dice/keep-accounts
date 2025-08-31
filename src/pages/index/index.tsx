import { useState } from "react";
import { View, Button, Text, Image } from "@tarojs/components";
import { Home } from "./home";

import "./index.css";
import Taro from "@tarojs/taro";
import { getUserInfo } from "@/apis";
import { cloudLogin } from "@/apis/cloud";

// 导入RoomOfHistory
import { RoomOfHistory } from "./roomHistory";

const Index = () => {
  const [isInRoom] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [userInfo, setUserInfo] = useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  Taro.useLoad(async () => {
    try {
      console.log('首页初始化开始 - 用户区域版本');
      
      // 检查本地存储
      const openid = Taro.getStorageSync("openid");
      const storedUserInfo = Taro.getStorageSync("userInfo");
      
      console.log('本地登录状态:', {
        hasOpenid: !!openid,
        hasUserInfo: !!storedUserInfo,
        userName: storedUserInfo?.name || storedUserInfo?.nickName || '未设置'
      });
      
      // 如果有用户信息，设置为已登录状态
      if (storedUserInfo && (storedUserInfo.name || storedUserInfo.nickName)) {
        setUserInfo(storedUserInfo);
        setIsLoggedIn(true);
      }
      
      setIsInitialized(true);
      
      console.log('首页初始化完成 - 用户区域版本');
      
    } catch (error) {
      console.error('初始化失败:', error);
      setIsInitialized(true);
    }
  });
  
  // 处理用户登录
  const handleLogin = async () => {
    try {
      setIsLoading(true);
      Taro.showLoading({ title: '登录中...' });
      
      // 使用 getUserInfo 获取用户信息（会弹出授权窗口）
      const userInfoResult: any = await getUserInfo();
      console.log('获取用户信息成功:', userInfoResult);
      
      // 调用云函数进行登录
      const loginResult = await cloudLogin(userInfoResult);
      console.log('云端登录成功:', loginResult);
      
      // 更新用户状态
      if (loginResult && loginResult.user) {
        const completeUserInfo = {
          name: loginResult.user.name || userInfoResult.nickName,
          nickName: loginResult.user.name || userInfoResult.nickName,
          avatarUrl: loginResult.user.avatarUrl || userInfoResult.avatarUrl || '',
          openid: loginResult.openid || userInfoResult.openid
        };
        
        // 更新本地存储
        Taro.setStorageSync('userInfo', completeUserInfo);
        if (loginResult.openid) {
          Taro.setStorageSync('openid', loginResult.openid);
        }
        
        // 更新状态
        setUserInfo(completeUserInfo);
        setIsLoggedIn(true);
        
        Taro.showToast({
          title: '登录成功',
          icon: 'success'
        });
      }
    } catch (error) {
      console.error('登录失败:', error);
      Taro.showToast({
        title: '登录失败',
        icon: 'none'
      });
    } finally {
      setIsLoading(false);
      Taro.hideLoading();
    }
  };

  // 渲染用户区域
  const renderUserArea = () => {
    if (isLoggedIn && userInfo) {
      return (
        <View className="user-area">
          <View className="user-avatar">
            {userInfo.avatarUrl ? (
              <Image className="user-avatar-image" src={userInfo.avatarUrl} />
            ) : (
              <View className="user-avatar-placeholder">
                {(userInfo.name || userInfo.nickName || '用户').charAt(0)}
              </View>
            )}
          </View>
          <View className="user-info">
            <Text className="user-name">{userInfo.name || userInfo.nickName || '微信用户'}</Text>
            <Text className="user-status">已登录</Text>
          </View>
        </View>
      );
    } else {
      return (
        <View className="user-area">
          <View className="user-avatar">
            <View className="user-avatar-placeholder">游</View>
          </View>
          <View className="user-info">
            <Text className="user-name">游客</Text>
            <Text className="user-status">未登录</Text>
          </View>
          <Button 
            className="login-button" 
            onClick={handleLogin}
            loading={isLoading}
            disabled={isLoading}
          >
            微信登录
          </Button>
        </View>
      );
    }
  };

  return (
    <View className="wrapper">
      {isInitialized && !isInRoom && (
        <>
          <View className="page-header">
            <View>
              <Text className="page-title">小程序首页</Text>
              <Text className="page-subtitle">欢迎使用傅子记账</Text>
            </View>
          </View>
          
          {/* 先显示Home组件 */}
          <Home isLoggedIn={isLoggedIn} />
          
          {/* 用户区域移到按钮下面 */}
          {renderUserArea()}
          
          {/* 显示最近的房间 */}
          <RoomOfHistory />
        </>
      )}
    </View>
  );
};

export default Index;
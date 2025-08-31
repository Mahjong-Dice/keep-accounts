import { View, Text, Button } from "@tarojs/components";
import { FC } from "react";
import Taro from "@tarojs/taro";
import { cloudCreateRoom, cloudJoinRoom } from "@/apis/cloud";

import "../../styles/css/home.css";

interface IHomeProps { 
  isLoggedIn?: boolean;
}

export const Home: FC<IHomeProps> = ({ isLoggedIn = false }) => {
  const handleJoinClick = async () => {
    try {
      // 如果未登录，先提示登录
      if (!isLoggedIn) {
        Taro.showModal({
          title: '提示',
          content: '请先登录后再加入房间',
          showCancel: false
        });
        return;
      }
      
      Taro.showLoading({
        title: '加入房间中...'
      });
      
      const res: any = await Taro.showModal({
        title: '加入房间',
        content: '',
        // @ts-ignore
        placeholderText: '请输入房间ID',
        editable: true,
      });
      
      if (res.confirm) {
        const roomId = res.content.trim();
        
        // 加入房间
        await cloudJoinRoom(roomId);
        
        Taro.nextTick(async () => {
          await Taro.switchTab({
            url: "/pages/room/index",
          });
          Taro.showToast({
            title: '加入房间成功',
            icon: 'success'
          });
        })
      }
    } catch (error) {
      console.log("加入房间失败", error);
      Taro.showToast({
        title: '加入房间失败',
        icon: 'none'
      });
    } finally {
      setTimeout(() => {
        Taro.hideLoading();
      }, 1000);
    }
  };

  const handleCreateClick = async () => {
    try {
      // 如果未登录，先提示登录
      if (!isLoggedIn) {
        Taro.showModal({
          title: '提示',
          content: '请先登录后再创建房间',
          showCancel: false
        });
        return;
      }
      
      Taro.showLoading({
        title: '创建房间中...'
      });
      
      console.log('开始创建房间流程');
      
      // 创建房间
      const roomResult = await cloudCreateRoom({ name: '傻子记账' });
      console.log('创建房间成功:', roomResult);
      
      Taro.switchTab({
        url: "/pages/room/index",
      });
      
      Taro.showToast({
        title: '创建房间成功',
        icon: 'success'
      });
      
    } catch (error) {
      console.error('创建房间失败:', error);
      const errorMessage = error instanceof Error ? error.message : '创建房间失败';
      Taro.showToast({
        title: errorMessage,
        icon: 'none',
        duration: 3000
      });
    } finally {
      Taro.hideLoading();
    }
  };

  return (
    <View className="home">
      <View className="app-intro">
        <View className="logo">记</View>
        <View className="title">傻子记账</View>
        <Text className="desc">简单、便捷的多人记账工具</Text>
        
        <View className="button-group">
          <Button 
            className="button" 
            onClick={handleCreateClick}
            disabled={!isLoggedIn}
          >
            创建房间
          </Button>
          <Button 
            className="button button-join" 
            onClick={handleJoinClick}
            disabled={!isLoggedIn}
          >
            加入房间
          </Button>
        </View>
      </View>
      
      {/* 移除了最近的房间区域，它将会显示在用户区域之后 */}
    </View>
  );
};

export default Home;

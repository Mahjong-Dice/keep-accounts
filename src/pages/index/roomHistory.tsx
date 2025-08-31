import { View, Text } from "@tarojs/components";
import React from "react";
import "@/styles/css/home.css";

export const RoomOfHistory = () => {
  return (
    <View className="recent-rooms">
      <View className="his">
        <Text className="his-title">最近的房间</Text>
        <View className="his-item">
          <View className="his-item-avator">聚</View>
          <View className="his-item-content">
            <Text className="his-item-title">聚餐AA</Text>
            <Text className="his-item-desc">4人 · 创建于今天</Text>
          </View>
          <View className="arrow-right"></View>
        </View>
        
        <View className="his-item">
          <View className="his-item-avator">牌</View>
          <View className="his-item-content">
            <Text className="his-item-title">打牌局</Text>
            <Text className="his-item-desc">6人 · 创建于昨天</Text>
          </View>
          <View className="arrow-right"></View>
        </View>
      </View>
    </View>
  );
};
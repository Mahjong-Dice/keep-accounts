import { View, Text, Button } from "@tarojs/components";
import { useState } from "react";
import Taro from "@tarojs/taro";
import { cloudLogin, cloudCreateRoom, cloudCleanUserData } from "@/apis/cloud";
import { getUserInfo } from "@/apis";

const DebugPage = () => {
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    console.log(message);
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  // 测试云开发连接
  const testCloudConnection = async () => {
    try {
      addLog("开始测试云开发连接...");
      
      if (process.env.TARO_ENV !== 'weapp') {
        addLog("❌ 当前不在微信小程序环境");
        return;
      }

      const result = await Taro.cloud.callFunction({
        name: 'testFunction',
        data: {}
      });

      addLog("✅ 云函数调用成功");
      addLog(`返回结果: ${JSON.stringify(result.result, null, 2)}`);
      
    } catch (error) {
      addLog(`❌ 云函数调用失败: ${error.message}`);
      console.error('云函数调用失败:', error);
    }
  };

  // 测试用户登录
  const testUserLogin = async () => {
    try {
      addLog("开始测试用户登录...");
      
      // 获取用户信息
      const userInfo = await getUserInfo();
      addLog(`✅ 获取用户信息成功: ${userInfo.nickName}`);
      
      // 云开发登录
      const loginResult = await cloudLogin(userInfo);
      addLog(`✅ 云开发登录成功`);
      addLog(`登录结果: ${JSON.stringify(loginResult, null, 2)}`);
      
    } catch (error) {
      addLog(`❌ 用户登录失败: ${error.message}`);
      console.error('用户登录失败:', error);
    }
  };

  // 测试创建房间
  const testCreateRoom = async () => {
    try {
      addLog("开始测试创建房间...");
      
      // 先登录
      const userInfo = await getUserInfo();
      await cloudLogin(userInfo);
      addLog("✅ 用户登录完成");
      
      // 创建房间
      const roomResult = await cloudCreateRoom({ name: '测试房间' });
      addLog(`✅ 创建房间成功`);
      addLog(`房间结果: ${JSON.stringify(roomResult, null, 2)}`);
      
    } catch (error) {
      addLog(`❌ 创建房间失败: ${error.message}`);
      console.error('创建房间失败:', error);
    }
  };

  // 测试清理数据
  const testCleanData = async () => {
    try {
      addLog("开始测试清理数据...");
      
      const result = await cloudCleanUserData();
      addLog(`✅ 清理数据成功`);
      addLog(`清理结果: ${JSON.stringify(result, null, 2)}`);
      
    } catch (error) {
      addLog(`❌ 清理数据失败: ${error.message}`);
      console.error('清理数据失败:', error);
    }
  };

  return (
    <View style={{ padding: '20px' }}>
      <Text style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '20px' }}>
        云函数调试页面
      </Text>
      
      <View style={{ marginBottom: '20px' }}>
        <Button 
          onClick={testCloudConnection}
          style={{ marginBottom: '10px', backgroundColor: '#007AFF', color: 'white' }}
        >
          测试云开发连接
        </Button>
        
        <Button 
          onClick={testUserLogin}
          style={{ marginBottom: '10px', backgroundColor: '#34C759', color: 'white' }}
        >
          测试用户登录
        </Button>
        
        <Button 
          onClick={testCreateRoom}
          style={{ marginBottom: '10px', backgroundColor: '#FF9500', color: 'white' }}
        >
          测试创建房间
        </Button>
        
        <Button 
          onClick={testCleanData}
          style={{ marginBottom: '10px', backgroundColor: '#FF3B30', color: 'white' }}
        >
          测试清理数据
        </Button>
        
        <Button 
          onClick={clearLogs}
          style={{ backgroundColor: '#8E8E93', color: 'white' }}
        >
          清除日志
        </Button>
      </View>

      <View style={{ 
        backgroundColor: '#f5f5f5', 
        padding: '10px', 
        borderRadius: '5px',
        maxHeight: '400px',
        overflowY: 'scroll'
      }}>
        <Text style={{ fontWeight: 'bold', marginBottom: '10px' }}>调试日志:</Text>
        {logs.map((log, index) => (
          <Text key={index} style={{ 
            display: 'block', 
            fontSize: '12px', 
            marginBottom: '5px',
            color: log.includes('❌') ? '#FF3B30' : log.includes('✅') ? '#34C759' : '#333'
          }}>
            {log}
          </Text>
        ))}
        {logs.length === 0 && (
          <Text style={{ color: '#8E8E93', fontSize: '12px' }}>
            暂无日志，点击上方按钮开始测试
          </Text>
        )}
      </View>
    </View>
  );
};

export default DebugPage;
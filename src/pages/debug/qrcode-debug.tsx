import { useState, useEffect } from 'react'
import { View, Text, Button, Input } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { cloudJoinRoom } from '@/apis/cloud';
import "@/styles/css/room.css";

const QRCodeDebugPage = () => {
  const [pageParams, setPageParams] = useState<any>({});
  const [deviceInfo, setDeviceInfo] = useState<any>({});
  const [testRoomId, setTestRoomId] = useState('');
  const [testResult, setTestResult] = useState('');
  const [loadTime, setLoadTime] = useState(new Date().toLocaleString());
  
  // 获取页面参数
  useEffect(() => {
    // 获取设备信息
    try {
      const systemInfo = Taro.getSystemInfoSync();
      setDeviceInfo(systemInfo);
      console.log('设备信息:', systemInfo);
    } catch (error) {
      console.error('获取设备信息失败:', error);
    }
  }, []);
  
  // 在页面加载时获取参数
  Taro.useLoad((options) => {
    console.log('iOS调试页面加载，获取参数 - 版本v1.0:', options);
    console.log('页面加载时间:', loadTime);
    console.log('参数类型:', typeof options);
    console.log('参数键值:', Object.keys(options));
    setPageParams(options);
    
    // 如果有scene参数，自动填入测试输入框
    if (options.scene) {
      console.log('检测到scene参数:', options.scene);
      setTestRoomId(String(options.scene));
    } else if (options.roomId) {
      console.log('检测到roomId参数:', options.roomId);
      setTestRoomId(String(options.roomId));
    }
  });
  
  // 测试加入房间
  const handleTestJoinRoom = async () => {
    if (!testRoomId) {
      setTestResult('请输入房间ID');
      return;
    }
    
    setTestResult('正在测试加入房间...');
    
    try {
      console.log('开始测试加入房间:', testRoomId);
      const result = await cloudJoinRoom(testRoomId);
      console.log('测试加入房间结果:', result);
      setTestResult(JSON.stringify(result, null, 2));
      
      // 测试成功提示
      Taro.showToast({
        title: '测试完成',
        icon: 'success',
        duration: 2000
      });
    } catch (error) {
      console.error('测试加入房间失败:', error);
      setTestResult(`测试失败: ${error.message}`);
      
      // 显示错误详情
      Taro.showModal({
        title: '测试失败',
        content: `错误信息: ${error.message}`,
        showCancel: false
      });
    }
  };
  
  // 跳转到正常房间页面
  const handleGoToRoomPage = () => {
    Taro.navigateTo({
      url: '/pages/room/index'
    });
  };
  
  return (
    <View style={{ padding: '20px' }}>
      <Text style={{ fontSize: '18px', fontWeight: 'bold', display: 'block', marginBottom: '10px' }}>iOS设备扫码测试页面</Text>
      
      <View style={{ marginTop: '20px', backgroundColor: '#f0f9ff', padding: '10px', borderRadius: '5px' }}>
        <Text style={{ fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>设备信息:</Text>
        <Text style={{ display: 'block', fontSize: '14px' }}>平台: {deviceInfo.platform}</Text>
        <Text style={{ display: 'block', fontSize: '14px' }}>系统: {deviceInfo.system}</Text>
        <Text style={{ display: 'block', fontSize: '14px' }}>微信版本: {deviceInfo.version}</Text>
        <Text style={{ display: 'block', fontSize: '14px' }}>SDKVersion: {deviceInfo.SDKVersion}</Text>
        <Text style={{ display: 'block', fontSize: '14px' }}>品牌型号: {deviceInfo.brand} {deviceInfo.model}</Text>
      </View>
      
      <View style={{ marginTop: '20px', backgroundColor: '#fff9f0', padding: '10px', borderRadius: '5px' }}>
        <Text style={{ fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>页面参数:</Text>
        <View style={{ backgroundColor: '#f5f5f5', padding: '10px', borderRadius: '5px', whiteSpace: 'pre-wrap', fontSize: '13px', wordBreak: 'break-all' }}>
          {JSON.stringify(pageParams, null, 2) || '无参数'}
        </View>
      </View>
      
      <View style={{ marginTop: '20px', backgroundColor: '#f0fff4', padding: '10px', borderRadius: '5px' }}>
        <Text style={{ fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>测试加入房间:</Text>
        <Input 
          style={{ border: '1px solid #ccc', padding: '8px', borderRadius: '5px', marginBottom: '10px', backgroundColor: 'white' }}
          value={testRoomId}
          onInput={e => setTestRoomId(e.detail.value)}
          placeholder="输入房间ID/邀请码"
        />
        <Button 
          onClick={handleTestJoinRoom} 
          style={{ marginBottom: '10px', backgroundColor: '#4CAF50', color: 'white' }}
        >
          测试加入房间
        </Button>
        <Button 
          onClick={handleGoToRoomPage}
          style={{ backgroundColor: '#2196F3', color: 'white' }}
        >
          前往正常房间页面
        </Button>
      </View>
      
      <View style={{ marginTop: '20px', backgroundColor: '#f5f0fa', padding: '10px', borderRadius: '5px' }}>
        <Text style={{ fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>测试结果:</Text>
        <View style={{ backgroundColor: '#f5f5f5', padding: '10px', borderRadius: '5px', whiteSpace: 'pre-wrap', fontSize: '13px', maxHeight: '200px', overflow: 'auto' }}>
          {testResult || '无结果'}
        </View>
      </View>
      
      <Text style={{ marginTop: '20px', fontSize: '12px', color: '#999', textAlign: 'center', display: 'block' }}>
        页面加载时间: {loadTime}
      </Text>
    </View>
  );
};

export default QRCodeDebugPage;

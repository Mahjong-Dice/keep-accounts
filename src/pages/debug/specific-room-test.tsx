import { View, Text, Button, Input, Textarea } from "@tarojs/components";
import Taro, { useLoad } from "@tarojs/taro";
import { useState, useEffect } from "react";
import { cloudDebugIOS, cloudJoinRoom, cloudGetUserRoom, cloudJoinAndGetRoom } from "@/apis/cloud";

const SpecificRoomTestPage = () => {
  const [deviceInfo, setDeviceInfo] = useState<any>({});
  const [testRoomId, setTestRoomId] = useState('2YGK33'); // 默认测试房间号
  const [testResult, setTestResult] = useState('');
  const [isTesting, setIsTesting] = useState(false);

  // 页面加载获取设备信息
  useLoad(() => {
    console.log('🔍 特定房间测试页面加载 v1.0');
    
    // 获取设备信息
    const systemInfo = Taro.getSystemInfoSync();
    setDeviceInfo({
      platform: systemInfo.platform,
      version: systemInfo.version,
      SDKVersion: systemInfo.SDKVersion,
      model: systemInfo.model,
      brand: systemInfo.brand,
      isIOS: systemInfo.platform === 'ios'
    });
  });

  // 调试特定房间
  const handleTestSpecificRoom = async () => {
    try {
      setIsTesting(true);
      setTestResult('正在测试特定房间...');
      
      // 测试指定房间号
      console.log('🍎 测试特定房间:', testRoomId);
      
      // 1. 直接查询房间详情
      const debugResult = await cloudDebugIOS({ roomId: testRoomId });
      console.log('房间调试结果:', debugResult);
      
      // 2. 测试加入房间
      const joinResult = await cloudJoinRoom(testRoomId);
      console.log('加入房间结果:', joinResult);
      
      // 3. 测试获取房间信息
      const roomInfo = await cloudGetUserRoom();
      console.log('房间信息获取结果:', roomInfo);
      
      // 显示完整测试结果
      setTestResult(JSON.stringify({
        debugResult,
        joinResult,
        roomInfo
      }, null, 2));
      
    } catch (error) {
      console.error('测试失败:', error);
      setTestResult(`测试失败: ${error.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  // 测试组合API
  const handleTestJoinAndGetRoom = async () => {
    try {
      setIsTesting(true);
      setTestResult('正在测试组合API...');
      
      console.log('🔄 测试加入并获取房间信息API:', testRoomId);
      
      // 使用组合API
      const result = await cloudJoinAndGetRoom(testRoomId);
      console.log('组合API测试结果:', result);
      
      setTestResult(JSON.stringify(result, null, 2));
      
      if (result && result.success) {
        Taro.showToast({
          title: '测试成功',
          icon: 'success'
        });
      }
    } catch (error) {
      console.error('组合API测试失败:', error);
      setTestResult(`组合API测试失败: ${error.message}`);
      
      Taro.showToast({
        title: '测试失败',
        icon: 'none'
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <View style={{ padding: '20px' }}>
      <Text style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '20px' }}>
        🏠 特定房间测试页面
      </Text>
      
      {/* 设备信息 */}
      <View style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
        <Text style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>📱 设备信息</Text>
        <Text>平台: {deviceInfo.platform}</Text>
        <Text>是否iOS: {deviceInfo.isIOS ? '是' : '否'}</Text>
        <Text>系统版本: {deviceInfo.version}</Text>
        <Text>SDK版本: {deviceInfo.SDKVersion}</Text>
        <Text>设备型号: {deviceInfo.model}</Text>
        <Text>品牌: {deviceInfo.brand}</Text>
      </View>
      
      {/* 测试房间ID输入 */}
      <View style={{ marginBottom: '20px' }}>
        <Text style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>🏠 测试房间ID</Text>
        <Input
          value={testRoomId}
          onInput={(e) => setTestRoomId(e.detail.value)}
          placeholder="请输入房间ID，默认为2YGK33"
          style={{ 
            border: '1px solid #ddd', 
            padding: '10px', 
            borderRadius: '4px',
            marginBottom: '10px'
          }}
        />
      </View>
      
      {/* 操作按钮 */}
      <View style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <Button 
          onClick={handleTestSpecificRoom}
          disabled={isTesting}
          type="primary"
        >
          {isTesting ? '测试中...' : '1. 测试特定房间（调试+加入+查询）'}
        </Button>
        <Button 
          onClick={handleTestJoinAndGetRoom}
          disabled={isTesting}
          type="primary"
        >
          {isTesting ? '测试中...' : '2. 测试组合API (joinAndGetRoom)'}
        </Button>
      </View>
      
      {/* 测试结果 */}
      <View style={{ marginBottom: '20px' }}>
        <Text style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>📝 测试结果</Text>
        <Textarea 
          value={testResult} 
          style={{ width: '100%', height: '300px', backgroundColor: 'white', padding: '10px' }}
          disabled
        />
      </View>
      
      {/* 使用说明 */}
      <View style={{ padding: '15px', backgroundColor: '#e8f4ff', borderRadius: '8px' }}>
        <Text style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '10px' }}>💡 使用说明</Text>
        <Text>1. 此页面专门用于测试特定房间号（默认2YGK33）</Text>
        <Text>2. 选择需要的测试方式：逐步测试或组合API测试</Text>
        <Text>3. 测试结果将显示在下方文本框中</Text>
        <Text>4. 成功加入房间后，可点击返回返回房间页面</Text>
      </View>
    </View>
  );
};

export default SpecificRoomTestPage;
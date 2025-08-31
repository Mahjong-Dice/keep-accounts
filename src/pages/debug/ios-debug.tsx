import { View, Text, Button, Input, Textarea } from "@tarojs/components";
import Taro, { useLoad } from "@tarojs/taro";
import { useState, useEffect } from "react";
import { cloudDebugIOS, cloudJoinRoom } from "@/apis/cloud";

const IOSDebugPage = () => {
  const [pageParams, setPageParams] = useState<any>({});
  const [deviceInfo, setDeviceInfo] = useState<any>({});
  const [testRoomId, setTestRoomId] = useState('');
  const [testResult, setTestResult] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  // 页面加载获取参数
  useLoad((options) => {
    console.log('🍎 iOS调试页面加载，获取参数 - 版本v1.1:', options);
    
    setPageParams(options);
    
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
    
    // 检查参数中是否包含scene
    if (options.scene) {
      console.log('🍎 检测到scene参数:', options.scene);
      setTestRoomId(String(options.scene));
    }
  });

  // 测试调试云函数
  const handleTestDebugFunction = async () => {
    try {
      setIsTesting(true);
      setTestResult('正在测试...');
      
      console.log('🍎 调用调试云函数，参数:', { ...pageParams });
      
      const result = await cloudDebugIOS({ ...pageParams });
      
      console.log('🍎 调试云函数返回结果:', result);
      
      setTestResult(JSON.stringify(result, null, 2));
      
      // 如果找到了房间标识，自动填充到输入框
      if (result?.debugInfo?.processedIdentifier) {
        setTestRoomId(result.debugInfo.processedIdentifier);
      }
    } catch (error) {
      console.error('🍎 调试云函数调用失败:', error);
      setTestResult(`调试云函数调用失败: ${error.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  // 测试加入房间
  const handleTestJoinRoom = async () => {
    if (!testRoomId) {
      Taro.showToast({
        title: '请输入房间ID',
        icon: 'none'
      });
      return;
    }
    
    try {
      setIsJoining(true);
      setTestResult('正在加入房间...');
      
      console.log('🍎 测试加入房间，房间ID:', testRoomId);
      
      const result = await cloudJoinRoom(testRoomId);
      
      console.log('🍎 加入房间返回结果:', result);
      
      setTestResult(JSON.stringify(result, null, 2));
      
      if (result?.success) {
        Taro.showToast({
          title: '加入房间成功',
          icon: 'success'
        });
        
        // 3秒后跳转到房间页面
        setTimeout(() => {
          Taro.reLaunch({
            url: '/pages/room/index'
          });
        }, 3000);
      } else {
        Taro.showToast({
          title: result?.message || '加入房间失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('🍎 加入房间失败:', error);
      setTestResult(`加入房间失败: ${error.message}`);
      Taro.showToast({
        title: '加入房间失败',
        icon: 'none'
      });
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <View style={{ padding: '20px' }}>
      <Text style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '20px' }}>
        🍎 iOS设备扫码测试页面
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
      
      {/* 页面参数 */}
      <View style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
        <Text style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>📄 页面参数</Text>
        <Textarea 
          value={JSON.stringify(pageParams, null, 2)} 
          style={{ width: '100%', height: '150px', backgroundColor: 'white', padding: '10px' }}
          disabled
        />
      </View>
      
      {/* 测试房间ID输入 */}
      <View style={{ marginBottom: '20px' }}>
        <Text style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>🏠 测试房间ID</Text>
        <Input
          value={testRoomId}
          onInput={(e) => setTestRoomId(e.detail.value)}
          placeholder="请输入房间ID或扫描到的参数"
          style={{ 
            border: '1px solid #ddd', 
            padding: '10px', 
            borderRadius: '4px',
            marginBottom: '10px'
          }}
        />
      </View>
      
      {/* 操作按钮 */}
      <View style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        <Button 
          onClick={handleTestDebugFunction}
          disabled={isTesting}
          style={{ flex: 1 }}
        >
          {isTesting ? '测试中...' : '1. 测试调试云函数'}
        </Button>
        <Button 
          onClick={handleTestJoinRoom}
          disabled={isJoining}
          style={{ flex: 1 }}
        >
          {isJoining ? '加入中...' : '2. 测试加入房间'}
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
        <Text>1. 通过小程序码扫描进入此页面</Text>
        <Text>2. 点击"测试调试云函数"查看参数解析结果</Text>
        <Text>3. 如果解析出房间ID，可直接点击"测试加入房间"</Text>
        <Text>4. 也可以手动输入房间ID进行测试</Text>
      </View>
    </View>
  );
};

export default IOSDebugPage;
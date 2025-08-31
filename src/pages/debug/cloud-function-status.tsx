import { View, Text, Button } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { useState } from "react";

const CloudFunctionStatus = () => {
  const [status, setStatus] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);

  const checkCloudFunction = async (name: string) => {
    try {
      console.log(`检查云函数 ${name} 状态...`);
      
      // 简单ping测试
      const result = await Taro.cloud.callFunction({
        name,
        data: { action: 'ping' }
      });
      
      console.log(`云函数 ${name} 响应:`, result);
      
      return {
        available: true,
        result: result.result
      };
    } catch (error) {
      console.error(`云函数 ${name} 检查失败:`, error);
      return {
        available: false,
        error: error.message || String(error)
      };
    }
  };

  const runCheck = async () => {
    setLoading(true);
    // 需要检查的云函数列表
    const functions = ['createRoom', 'joinRoom', 'getUserInfo', 'debugIOS'];
    
    const results: Record<string, any> = {};
    for (const func of functions) {
      results[func] = await checkCloudFunction(func);
    }
    
    setStatus(results);
    setLoading(false);
  };
  
  // 检查完整版本信息
  const checkVersion = async () => {
    setLoading(true);
    try {
      const result = await Taro.cloud.callFunction({
        name: 'createRoom',
        data: { action: 'getVersion' }
      });
      
      setStatus(prev => ({
        ...prev,
        versionInfo: {
          available: true,
          result: result.result
        }
      }));
    } catch (error) {
      setStatus(prev => ({
        ...prev,
        versionInfo: {
          available: false,
          error: error.message || String(error)
        }
      }));
    } finally {
      setLoading(false);
    }
  };
  
  // 查询数据库状态
  const checkDatabase = async () => {
    setLoading(true);
    try {
      // 尝试查询一个房间信息，测试数据库连接
      const result = await Taro.cloud.callFunction({
        name: 'createRoom',
        data: { action: 'checkDatabase' }
      });
      
      setStatus(prev => ({
        ...prev,
        database: {
          available: true,
          result: result.result
        }
      }));
    } catch (error) {
      setStatus(prev => ({
        ...prev,
        database: {
          available: false,
          error: error.message || String(error)
        }
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ padding: '20px' }}>
      <Text style={{ fontSize: '20px', fontWeight: 'bold' }}>云函数状态检查</Text>
      
      <View style={{ marginTop: '10px' }}>
        <Text style={{ fontSize: '14px', color: '#666' }}>
          设备: {Taro.getSystemInfoSync().platform} | 
          系统: {Taro.getSystemInfoSync().system}
        </Text>
      </View>
      
      <View style={{ display: 'flex', marginTop: '20px', gap: '10px' }}>
        <Button 
          onClick={runCheck} 
          disabled={loading}
          type="primary"
          size="mini"
        >
          {loading ? '检查中...' : '基础检查'}
        </Button>
        
        <Button 
          onClick={checkVersion}
          disabled={loading}
          size="mini"
        >
          版本信息
        </Button>
        
        <Button 
          onClick={checkDatabase}
          disabled={loading}
          size="mini"
        >
          数据库检查
        </Button>
      </View>
      
      <View style={{ marginTop: '20px' }}>
        {Object.entries(status).map(([name, info]) => (
          <View key={name} style={{ 
            padding: '10px', 
            background: info.available ? '#e8f5e9' : '#ffebee',
            borderRadius: '4px',
            marginBottom: '10px'
          }}>
            <Text style={{ fontWeight: 'bold' }}>{name}: </Text>
            <Text>{info.available ? '可用 ✓' : '不可用 ✗'}</Text>
            <View style={{ fontSize: '12px', marginTop: '5px', whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(info.result || info.error, null, 2)}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

export default CloudFunctionStatus;
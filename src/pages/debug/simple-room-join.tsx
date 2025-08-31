import { View, Text, Button, Input } from "@tarojs/components";
import Taro from "@tarojs/taro";
import { useState } from "react";
import { cloudJoinRoom, cloudGetUserRoom } from "@/apis/cloud";

const SimpleRoomJoin = () => {
  const [roomId, setRoomId] = useState('2YGK33');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);

  const handleJoinRoom = async () => {
    setLoading(true);
    setResult('处理中...');
    try {
      // 参数简单处理
      const cleanRoomId = String(roomId || '').trim().replace(/[^A-Za-z0-9]/g, '');
      
      console.log('直接调用加入房间:', cleanRoomId);
      const res = await cloudJoinRoom(cleanRoomId);
      console.log('加入结果:', res);
      
      setResult(JSON.stringify(res, null, 2));
      
      if (res && res.success) {
        // 保存房间ID
        if (res.roomId) {
          Taro.setStorageSync("roomId", res.roomId);
        }
        
        Taro.showModal({
          title: '加入成功',
          content: '是否前往房间页面？',
          success: (modalRes) => {
            if (modalRes.confirm) {
              Taro.reLaunch({ url: '/pages/room/index' });
            }
          }
        });
      }
    } catch (error) {
      console.error('加入房间失败:', error);
      setResult('错误: ' + (error.message || JSON.stringify(error)));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckRoom = async () => {
    setLoading(true);
    setResult('获取房间信息中...');
    try {
      console.log('获取房间信息:');
      const roomInfo = await cloudGetUserRoom();
      console.log('房间信息结果:', roomInfo);
      
      setResult(JSON.stringify(roomInfo, null, 2));
    } catch (error) {
      console.error('获取房间信息失败:', error);
      setResult('错误: ' + (error.message || JSON.stringify(error)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ padding: '20px' }}>
      <Text style={{ fontSize: '20px', fontWeight: 'bold' }}>简化版房间加入测试</Text>
      
      <View style={{ marginTop: '20px' }}>
        <Text>设备类型: {Taro.getSystemInfoSync().platform}</Text>
        <Text style={{ display: 'block', marginTop: '5px' }}>
          设备信息: {Taro.getSystemInfoSync().model || '未知'}
        </Text>
      </View>
      
      <View style={{ marginTop: '20px' }}>
        <Input
          value={roomId}
          onInput={e => setRoomId(e.detail.value)}
          placeholder="输入房间号"
          style={{ border: '1px solid #ddd', padding: '10px', borderRadius: '4px' }}
        />
      </View>
      
      <View style={{ display: 'flex', marginTop: '20px', gap: '10px' }}>
        <Button 
          onClick={handleJoinRoom} 
          disabled={loading}
          type="primary"
          style={{ flex: 1 }}
        >
          {loading ? '处理中...' : '直接加入房间'}
        </Button>
        
        <Button 
          onClick={handleCheckRoom}
          disabled={loading}
          style={{ flex: 1 }}
        >
          检查当前房间
        </Button>
      </View>
      
      <View style={{ marginTop: '20px' }}>
        <Text style={{ fontWeight: 'bold' }}>结果:</Text>
        <View style={{ 
          padding: '10px', 
          background: '#f5f5f5', 
          borderRadius: '4px',
          marginTop: '10px',
          whiteSpace: 'pre-wrap',
          maxHeight: '400px',
          overflow: 'auto'
        }}>
          {result || '尚未执行'}
        </View>
      </View>
    </View>
  );
};

export default SimpleRoomJoin;
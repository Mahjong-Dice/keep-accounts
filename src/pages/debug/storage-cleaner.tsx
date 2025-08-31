import React from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';

const StorageCleaner = () => {
  // 清理所有本地存储
  const clearAllStorage = () => {
    try {
      console.log('=== 开始清理存储空间 ===');
      
      // 清理同步存储
      Taro.clearStorageSync();
      console.log('✅ 同步存储清理完成');
      
      // 清理异步存储
      Taro.clearStorage({
        success: () => {
          console.log('✅ 异步存储清理完成');
        },
        fail: (err) => {
          console.error('❌ 异步存储清理失败:', err);
        }
      });
      
      // 清理文件存储
      Taro.getFileSystemManager().removeSavedFile({
        filePath: '',
        success: () => {
          console.log('✅ 文件存储清理完成');
        },
        fail: (err) => {
          console.log('ℹ️ 文件存储清理:', err.errMsg);
        }
      });
      
      Taro.showToast({
        title: '存储空间清理完成',
        icon: 'success',
        duration: 2000
      });
      
      console.log('=== 存储空间清理完成 ===');
      
    } catch (error) {
      console.error('存储清理失败:', error);
      Taro.showToast({
        title: '清理失败',
        icon: 'none'
      });
    }
  };
  
  // 查看存储使用情况
  const checkStorageInfo = () => {
    console.log('=== 检查存储使用情况 ===');
    
    // 检查存储信息
    Taro.getStorageInfo({
      success: (res) => {
        console.log('当前存储使用情况:', {
          keys: res.keys,
          currentSize: res.currentSize,
          limitSize: res.limitSize
        });
        
        Taro.showModal({
          title: '存储使用情况',
          content: `当前大小: ${res.currentSize}KB\n限制大小: ${res.limitSize}KB\n存储项目: ${res.keys.length}个`,
          showCancel: false
        });
      },
      fail: (err) => {
        console.error('获取存储信息失败:', err);
      }
    });
  };
  
  // 选择性清理
  const selectiveClear = () => {
    console.log('=== 选择性清理 ===');
    
    Taro.getStorageInfo({
      success: (res) => {
        const storageKeys = res.keys;
        console.log('存储的键值:', storageKeys);
        
        // 保留重要信息，清理其他
        const keysToKeep = ['openid', 'userInfo'];
        const keysToClear = storageKeys.filter(key => !keysToKeep.includes(key));
        
        keysToClear.forEach(key => {
          try {
            Taro.removeStorageSync(key);
            console.log(`✅ 清理键值: ${key}`);
          } catch (error) {
            console.error(`❌ 清理键值失败 ${key}:`, error);
          }
        });
        
        Taro.showToast({
          title: `清理了${keysToClear.length}个项目`,
          icon: 'success'
        });
        
        console.log('选择性清理完成，保留的键值:', keysToKeep);
      }
    });
  };
  
  return (
    <View style={{
      padding: '40rpx',
      minHeight: '100vh',
      backgroundColor: '#f5f5f5'
    }}>
      <View style={{
        backgroundColor: 'white',
        borderRadius: '16rpx',
        padding: '40rpx',
        marginBottom: '30rpx'
      }}>
        <Text style={{
          fontSize: '36rpx',
          fontWeight: 'bold',
          color: '#333',
          marginBottom: '20rpx',
          display: 'block'
        }}>🧹 存储空间清理工具</Text>
        
        <Text style={{
          fontSize: '28rpx',
          color: '#666',
          lineHeight: '1.5',
          marginBottom: '40rpx',
          display: 'block'
        }}>
          检测到存储空间不足，请选择清理方式：
        </Text>
        
        <View style={{ marginBottom: '30rpx' }}>
          <Button 
            type="primary" 
            onClick={checkStorageInfo}
            style={{ marginBottom: '20rpx' }}
          >
            📊 查看存储使用情况
          </Button>
        </View>
        
        <View style={{ marginBottom: '30rpx' }}>
          <Button 
            type="warn" 
            onClick={selectiveClear}
            style={{ marginBottom: '20rpx' }}
          >
            🧽 选择性清理（保留用户信息）
          </Button>
        </View>
        
        <View style={{ marginBottom: '30rpx' }}>
          <Button 
            type="default" 
            onClick={clearAllStorage}
            style={{ backgroundColor: '#ff4757', color: 'white' }}
          >
            🗑️ 完全清理（清除所有数据）
          </Button>
        </View>
        
        <View style={{
          backgroundColor: '#fff3cd',
          border: '1px solid #ffeaa7',
          borderRadius: '8rpx',
          padding: '20rpx',
          marginTop: '30rpx'
        }}>
          <Text style={{
            fontSize: '24rpx',
            color: '#856404',
            lineHeight: '1.4'
          }}>
            ⚠️ 注意：完全清理会删除所有本地数据，包括登录状态和用户信息。清理后需要重新登录。
          </Text>
        </View>
      </View>
      
      <View style={{
        backgroundColor: 'white',
        borderRadius: '16rpx',
        padding: '40rpx'
      }}>
        <Text style={{
          fontSize: '32rpx',
          fontWeight: 'bold',
          color: '#333',
          marginBottom: '20rpx',
          display: 'block'
        }}>📋 清理后的建议</Text>
        
        <Text style={{
          fontSize: '26rpx',
          color: '#666',
          lineHeight: '1.6',
          display: 'block'
        }}>
          1. 重新测试老用户创建房间功能{'\n'}
          2. 验证微信分享功能是否正常{'\n'}
          3. 如果选择完全清理，需要重新登录
        </Text>
      </View>
    </View>
  );
};

export default StorageCleaner;
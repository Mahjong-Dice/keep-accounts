import { useState } from 'react'
import { View, Text, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import './auth-checker.scss'

export default function AuthChecker() {
  const [testResult, setTestResult] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)

  const testWechatConfig = async () => {
    setIsLoading(true)
    setTestResult(null)

    try {
      console.log('🔍 开始测试微信配置和认证状态...')
      
      // 调用云函数测试配置
      const result = await Taro.cloud.callFunction({
        name: 'createRoom',
        data: {
          action: 'testConfig' // 新增的测试接口
        }
      })

      console.log('测试结果:', result)
      setTestResult(result.result)
      
    } catch (error) {
      console.error('测试失败:', error)
      setTestResult({
        success: false,
        error: error.message,
        type: 'call_failed'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const createTestRoom = async () => {
    setIsLoading(true)
    
    try {
      console.log('🧪 创建测试房间以检查二维码生成...')
      
      const result = await Taro.cloud.callFunction({
        name: 'createRoom',
        data: {
          action: 'create',
          roomData: {
            name: '认证测试房间'
          }
        }
      })

      console.log('创建测试房间结果:', result)
      
      if (result.result.success) {
        Taro.showToast({
          title: '测试房间创建成功，请查看控制台日志',
          icon: 'success'
        })
      } else {
        Taro.showToast({
          title: '创建失败: ' + result.result.error,
          icon: 'error'
        })
      }
      
    } catch (error) {
      console.error('创建测试房间失败:', error)
      Taro.showToast({
        title: '测试失败: ' + error.message,
        icon: 'error'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const renderResult = () => {
    if (!testResult) return null

    return (
      <View className="result-container">
        <Text className="result-title">🔍 配置检查结果</Text>
        
        {testResult.success ? (
          <View className="success-result">
            <Text className="status">✅ 配置检查通过</Text>
            {testResult.authStatus && (
              <View className="auth-info">
                <Text className="label">认证状态:</Text>
                <Text className={`value ${testResult.authStatus.verified ? 'verified' : 'pending'}`}>
                  {testResult.authStatus.verified ? '已认证' : '认证中'}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View className="error-result">
            <Text className="status">❌ 配置检查失败</Text>
            <Text className="error-msg">{testResult.error}</Text>
            
            {testResult.errorCode && (
              <View className="error-detail">
                <Text className="label">错误代码:</Text>
                <Text className="value">{testResult.errorCode}</Text>
                
                <View className="suggestion">
                  <Text className="suggestion-title">💡 解决建议:</Text>
                  {testResult.errorCode === 40013 && (
                    <Text className="suggestion-text">
                      小程序可能未通过认证，请等待微信认证审核完成
                    </Text>
                  )}
                  {testResult.errorCode === 40001 && (
                    <Text className="suggestion-text">
                      AppSecret错误或小程序未认证，请检查配置或等待认证
                    </Text>
                  )}
                  {testResult.errorCode === 40164 && (
                    <Text className="suggestion-text">
                      小程序需要发布并通过认证后才能使用小程序码API
                    </Text>
                  )}
                  {testResult.errorCode === 61024 && (
                    <Text className="suggestion-text">
                      小程序码生成需要已认证的小程序，请等待认证完成
                    </Text>
                  )}
                </View>
              </View>
            )}
          </View>
        )}
      </View>
    )
  }

  return (
    <View className="auth-checker">
      <View className="header">
        <Text className="title">🔐 小程序认证状态检查</Text>
        <Text className="subtitle">
          诊断小程序码生成问题，检查认证状态对功能的影响
        </Text>
      </View>

      <View className="content">
        <View className="info-section">
          <Text className="section-title">ℹ️ 认证对功能的影响</Text>
          <View className="info-list">
            <Text className="info-item">• 小程序码生成API需要已认证的小程序</Text>
            <Text className="info-item">• 认证期间API调用会返回40013等错误</Text>
            <Text className="info-item">• 装饰性分享界面不受认证状态影响</Text>
          </View>
        </View>

        <View className="action-section">
          <Button 
            className="test-btn primary"
            onClick={testWechatConfig}
            loading={isLoading}
          >
            🔍 检查微信配置状态
          </Button>
          
          <Button 
            className="test-btn secondary"
            onClick={createTestRoom}
            loading={isLoading}
          >
            🧪 创建测试房间（查看日志）
          </Button>
        </View>

        {renderResult()}

        <View className="instruction-section">
          <Text className="section-title">📋 使用说明</Text>
          <View className="instruction-list">
            <Text className="instruction-item">
              1. 点击"检查微信配置状态"查看当前配置是否正确
            </Text>
            <Text className="instruction-item">
              2. 点击"创建测试房间"并查看控制台日志中的详细错误信息
            </Text>
            <Text className="instruction-item">
              3. 如果出现40013等认证相关错误，说明需要等待小程序认证完成
            </Text>
            <Text className="instruction-item">
              4. 认证完成前，分享功能会显示装饰性界面，功能正常但无法扫码
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}
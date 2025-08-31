import { useState, useEffect } from 'react'
import { View, Text, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import './scan-debug.scss'

export default function ScanDebug() {
  const [scanInfo, setScanInfo] = useState<any>(null)
  const [allParams, setAllParams] = useState<any>({})
  const [currentPageInfo, setCurrentPageInfo] = useState<any>({})

  // 在页面加载时收集所有可能的参数
  Taro.useLoad((options) => {
    console.log('📱 扫码调试页面 useLoad 参数:', options)
    
    const debugInfo = {
      useLoadParams: options,
      timestamp: new Date().toLocaleString(),
      hasScene: !!options.scene,
      hasRoomId: !!options.roomId,
      sceneValue: options.scene,
      roomIdValue: options.roomId
    }
    
    setScanInfo(debugInfo)
    console.log('🔍 扫码调试信息:', debugInfo)
  })

  // 收集页面信息
  useEffect(() => {
    const collectPageInfo = () => {
      try {
        // 获取当前页面实例
        const instance = Taro.getCurrentInstance()
        const routerParams = instance?.router?.params || {}
        
        // 获取页面栈信息
        const pages = Taro.getCurrentPages()
        const currentPage = pages[pages.length - 1]
        
        // 收集所有可能的参数来源
        const allParamsData = {
          routerParams: routerParams,
          currentPageOptions: currentPage?.options || {},
          instanceParams: instance?.router?.params || {},
          pageStackLength: pages.length,
          currentRoute: currentPage?.route || '',
          currentPageInstance: {
            route: currentPage?.route,
            options: currentPage?.options,
            data: currentPage?.data
          }
        }
        
        setAllParams(allParamsData)
        
        const pageInfo = {
          route: currentPage?.route || '',
          stackLength: pages.length,
          hasOptions: !!(currentPage?.options && Object.keys(currentPage.options).length > 0),
          optionsCount: currentPage?.options ? Object.keys(currentPage.options).length : 0
        }
        
        setCurrentPageInfo(pageInfo)
        
        console.log('📊 页面信息收集完成:', {
          allParams: allParamsData,
          pageInfo: pageInfo
        })
        
      } catch (error) {
        console.error('❌ 收集页面信息失败:', error)
      }
    }
    
    // 延迟收集，确保页面完全加载
    const timer = setTimeout(collectPageInfo, 500)
    return () => clearTimeout(timer)
  }, [])

  // 模拟扫码场景测试
  const testScanScenario = async () => {
    try {
      console.log('🧪 开始模拟扫码测试...')
      
      // 模拟扫码后的参数
      const mockScanParams = {
        scene: 'P845V9',
        // 模拟其他可能的参数
        q: 'https://example.com/test',
        path: 'pages/room/index'
      }
      
      console.log('模拟扫码参数:', mockScanParams)
      
      // 尝试导航到房间页面并传递参数
      await Taro.navigateTo({
        url: `/pages/room/index?scene=${mockScanParams.scene}&from=scan_debug`
      })
      
    } catch (error) {
      console.error('❌ 模拟扫码测试失败:', error)
      Taro.showToast({
        title: '测试失败: ' + error.message,
        icon: 'none'
      })
    }
  }

  // 测试直接调用云函数
  const testCloudFunction = async () => {
    try {
      console.log('☁️ 测试云函数调用...')
      
      const testInviteCode = 'P845V9'
      const result = await Taro.cloud.callFunction({
        name: 'createRoom',
        data: {
          action: 'join',
          roomId: testInviteCode
        }
      })
      
      console.log('云函数测试结果:', result)
      
      Taro.showModal({
        title: '云函数测试结果',
        content: JSON.stringify(result.result, null, 2),
        showCancel: false
      })
      
    } catch (error) {
      console.error('❌ 云函数测试失败:', error)
      Taro.showToast({
        title: '云函数调用失败',
        icon: 'none'
      })
    }
  }

  // 检查本地存储
  const checkLocalStorage = () => {
    try {
      const openid = Taro.getStorageSync('openid')
      const userInfo = Taro.getStorageSync('userInfo')
      const roomId = Taro.getStorageSync('roomId')
      
      const storageInfo = {
        hasOpenid: !!openid,
        hasUserInfo: !!userInfo,
        hasRoomId: !!roomId,
        openid: openid,
        userInfo: userInfo,
        roomId: roomId
      }
      
      console.log('📱 本地存储信息:', storageInfo)
      
      Taro.showModal({
        title: '本地存储状态',
        content: `OpenID: ${openid ? '已设置' : '未设置'}\nUserInfo: ${userInfo ? '已设置' : '未设置'}\nRoomID: ${roomId ? '已设置' : '未设置'}`,
        showCancel: false
      })
      
    } catch (error) {
      console.error('❌ 检查本地存储失败:', error)
    }
  }

  return (
    <View className="scan-debug">
      <View className="header">
        <Text className="title">🔍 扫码调试工具</Text>
        <Text className="subtitle">监控小程序码扫码参数传递流程</Text>
      </View>

      <View className="content">
        {/* 扫码信息 */}
        <View className="section">
          <Text className="section-title">📱 扫码参数信息</Text>
          {scanInfo ? (
            <View className="info-box success">
              <Text className="info-item">⏰ 加载时间: {scanInfo.timestamp}</Text>
              <Text className="info-item">🎯 Scene参数: {scanInfo.hasScene ? `✅ ${scanInfo.sceneValue}` : '❌ 无'}</Text>
              <Text className="info-item">🏠 RoomId参数: {scanInfo.hasRoomId ? `✅ ${scanInfo.roomIdValue}` : '❌ 无'}</Text>
              <Text className="info-item">📄 useLoad参数: {JSON.stringify(scanInfo.useLoadParams)}</Text>
            </View>
          ) : (
            <View className="info-box warning">
              <Text className="info-item">⏳ 等待扫码参数...</Text>
            </View>
          )}
        </View>

        {/* 页面信息 */}
        <View className="section">
          <Text className="section-title">📄 页面状态信息</Text>
          <View className="info-box">
            <Text className="info-item">🛣️ 当前路由: {currentPageInfo.route}</Text>
            <Text className="info-item">📚 页面栈深度: {currentPageInfo.stackLength}</Text>
            <Text className="info-item">⚙️ 页面选项: {currentPageInfo.hasOptions ? `✅ ${currentPageInfo.optionsCount}个` : '❌ 无'}</Text>
          </View>
        </View>

        {/* 详细参数 */}
        <View className="section">
          <Text className="section-title">🔬 详细参数分析</Text>
          <View className="info-box">
            <Text className="param-label">Router参数:</Text>
            <Text className="param-value">{JSON.stringify(allParams.routerParams, null, 2)}</Text>
            
            <Text className="param-label">页面Options:</Text>
            <Text className="param-value">{JSON.stringify(allParams.currentPageOptions, null, 2)}</Text>
            
            <Text className="param-label">实例参数:</Text>
            <Text className="param-value">{JSON.stringify(allParams.instanceParams, null, 2)}</Text>
          </View>
        </View>

        {/* 测试按钮 */}
        <View className="action-section">
          <Button className="debug-btn primary" onClick={testScanScenario}>
            🧪 模拟扫码测试
          </Button>
          
          <Button className="debug-btn secondary" onClick={testCloudFunction}>
            ☁️ 测试云函数调用
          </Button>
          
          <Button className="debug-btn info" onClick={checkLocalStorage}>
            📱 检查本地存储
          </Button>
        </View>

        {/* 使用说明 */}
        <View className="instruction-section">
          <Text className="section-title">📋 使用说明</Text>
          <View className="instruction-list">
            <Text className="instruction-item">1. 如果通过小程序码扫码进入，上方应该显示Scene参数</Text>
            <Text className="instruction-item">2. 如果Scene参数为空，说明小程序码没有正确传递参数</Text>
            <Text className="instruction-item">3. 点击"模拟扫码测试"可以测试跳转逻辑</Text>
            <Text className="instruction-item">4. 点击"测试云函数"可以验证后端逻辑</Text>
            <Text className="instruction-item">5. 检查本地存储确认用户登录状态</Text>
          </View>
        </View>

        {/* 故障排除 */}
        <View className="troubleshoot-section">
          <Text className="section-title">🚨 故障排除</Text>
          <View className="troubleshoot-list">
            <Text className="troubleshoot-item">❌ 如果Scene参数为空 → 小程序码生成有问题</Text>
            <Text className="troubleshoot-item">❌ 如果有Scene但云函数失败 → 后端查询有问题</Text>
            <Text className="troubleshoot-item">❌ 如果云函数成功但页面不跳转 → 前端逻辑有问题</Text>
            <Text className="troubleshoot-item">✅ 如果一切正常但仍失败 → 可能是版本问题</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
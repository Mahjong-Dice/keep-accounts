import { useState } from 'react'
import { View, Text, Button, Input } from '@tarojs/components'
import Taro from '@tarojs/taro'
import './room-debug.scss'

export default function RoomDebug() {
  const [roomId, setRoomId] = useState('6f19061a-cfff-4355-9923-85a1f5e14c0c')
  const [inviteCode, setInviteCode] = useState('P845V9')
  const [testResult, setTestResult] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)

  // 直接查询数据库
  const queryByRoomId = async () => {
    setIsLoading(true)
    try {
      console.log('🔍 直接查询数据库 - 通过房间ID:', roomId)
      
      const db = Taro.cloud.database()
      const result = await db.collection('rooms').doc(roomId).get()
      
      console.log('数据库查询结果:', result)
      
      if (result.data) {
        setTestResult({
          success: true,
          type: 'roomId查询',
          data: result.data,
          found: true
        })
        console.log('✅ 找到房间:', result.data.name)
        console.log('房间邀请码:', result.data.inviteCode)
      } else {
        setTestResult({
          success: false,
          type: 'roomId查询',
          message: '房间不存在',
          found: false
        })
        console.log('❌ 房间不存在')
      }
    } catch (error) {
      console.error('查询失败:', error)
      setTestResult({
        success: false,
        type: 'roomId查询',
        error: error.message,
        found: false
      })
    } finally {
      setIsLoading(false)
    }
  }

  const queryByInviteCode = async () => {
    setIsLoading(true)
    try {
      console.log('🔍 直接查询数据库 - 通过邀请码:', inviteCode)
      
      const db = Taro.cloud.database()
      const result = await db.collection('rooms').where({
        inviteCode: inviteCode
      }).get()
      
      console.log('数据库查询结果:', result)
      
      if (result.data.length > 0) {
        setTestResult({
          success: true,
          type: 'inviteCode查询',
          data: result.data[0],
          found: true,
          count: result.data.length
        })
        console.log('✅ 找到房间:', result.data[0].name)
        console.log('房间ID:', result.data[0]._id)
      } else {
        setTestResult({
          success: false,
          type: 'inviteCode查询',
          message: '通过邀请码未找到房间',
          found: false,
          count: 0
        })
        console.log('❌ 通过邀请码未找到房间')
      }
    } catch (error) {
      console.error('查询失败:', error)
      setTestResult({
        success: false,
        type: 'inviteCode查询',
        error: error.message,
        found: false
      })
    } finally {
      setIsLoading(false)
    }
  }

  const testCloudFunction = async () => {
    setIsLoading(true)
    try {
      console.log('🔍 测试云函数加入房间 - 邀请码:', inviteCode)
      
      const result = await Taro.cloud.callFunction({
        name: 'createRoom',
        data: {
          action: 'join',
          roomId: inviteCode
        }
      })
      
      console.log('云函数测试结果:', result)
      setTestResult({
        success: result.result?.success || false,
        type: '云函数测试',
        data: result.result,
        cloudResult: true
      })
    } catch (error) {
      console.error('云函数测试失败:', error)
      setTestResult({
        success: false,
        type: '云函数测试',
        error: error.message,
        cloudResult: true
      })
    } finally {
      setIsLoading(false)
    }
  }

  const listAllRooms = async () => {
    setIsLoading(true)
    try {
      console.log('🔍 列出所有房间')
      
      const db = Taro.cloud.database()
      const result = await db.collection('rooms').limit(20).get()
      
      console.log('所有房间:', result.data)
      
      setTestResult({
        success: true,
        type: '所有房间列表',
        data: result.data,
        count: result.data.length,
        rooms: result.data.map(room => ({
          id: room._id,
          name: room.name,
          inviteCode: room.inviteCode,
          memberCount: room.members?.length || 0
        }))
      })
    } catch (error) {
      console.error('列出房间失败:', error)
      setTestResult({
        success: false,
        type: '所有房间列表',
        error: error.message
      })
    } finally {
      setIsLoading(false)
    }
  }

  const renderResult = () => {
    if (!testResult) return null

    return (
      <View className="result-container">
        <Text className="result-title">🔍 查询结果</Text>
        <Text className="result-type">类型: {testResult.type}</Text>
        
        {testResult.success ? (
          <View className="success-result">
            <Text className="status">✅ 查询成功</Text>
            
            {testResult.rooms && (
              <View className="room-list">
                <Text className="label">找到 {testResult.count} 个房间:</Text>
                {testResult.rooms.map((room, index) => (
                  <View key={index} className="room-item">
                    <Text className="room-name">{room.name}</Text>
                    <Text className="room-code">邀请码: {room.inviteCode}</Text>
                    <Text className="room-id">ID: {room.id.substring(0, 8)}...</Text>
                    <Text className="member-count">成员: {room.memberCount}</Text>
                  </View>
                ))}
              </View>
            )}
            
            {testResult.data && !testResult.rooms && (
              <View className="room-detail">
                <Text className="label">房间名称:</Text>
                <Text className="value">{testResult.data.name}</Text>
                
                <Text className="label">邀请码:</Text>
                <Text className="value">{testResult.data.inviteCode}</Text>
                
                <Text className="label">房间ID:</Text>
                <Text className="value">{testResult.data._id}</Text>
                
                <Text className="label">成员数量:</Text>
                <Text className="value">{testResult.data.members?.length || 0}</Text>
                
                {testResult.data.members && (
                  <View className="members">
                    <Text className="label">成员列表:</Text>
                    {testResult.data.members.map((member, index) => (
                      <Text key={index} className="member">{member.name} ({member.role})</Text>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        ) : (
          <View className="error-result">
            <Text className="status">❌ 查询失败</Text>
            {testResult.message && <Text className="error-msg">{testResult.message}</Text>}
            {testResult.error && <Text className="error-msg">{testResult.error}</Text>}
          </View>
        )}
      </View>
    )
  }

  return (
    <View className="room-debug">
      <View className="header">
        <Text className="title">🔍 房间查询调试工具</Text>
        <Text className="subtitle">诊断房间ID和邀请码的数据库关联问题</Text>
      </View>

      <View className="content">
        <View className="input-section">
          <View className="input-group">
            <Text className="input-label">房间ID:</Text>
            <Input
              className="input-field"
              value={roomId}
              onInput={(e) => setRoomId(e.detail.value)}
              placeholder="输入房间ID"
            />
          </View>
          
          <View className="input-group">
            <Text className="input-label">邀请码:</Text>
            <Input
              className="input-field"
              value={inviteCode}
              onInput={(e) => setInviteCode(e.detail.value)}
              placeholder="输入6位邀请码"
            />
          </View>
        </View>

        <View className="action-section">
          <Button 
            className="debug-btn primary"
            onClick={queryByRoomId}
            loading={isLoading}
          >
            🔍 按房间ID查询
          </Button>
          
          <Button 
            className="debug-btn secondary"
            onClick={queryByInviteCode}
            loading={isLoading}
          >
            🎯 按邀请码查询
          </Button>
          
          <Button 
            className="debug-btn warning"
            onClick={testCloudFunction}
            loading={isLoading}
          >
            ☁️ 测试云函数加入
          </Button>
          
          <Button 
            className="debug-btn info"
            onClick={listAllRooms}
            loading={isLoading}
          >
            📋 列出所有房间
          </Button>
        </View>

        {renderResult()}

        <View className="info-section">
          <Text className="section-title">📋 问题诊断步骤</Text>
          <View className="info-list">
            <Text className="info-item">1. 先按房间ID查询，确认房间是否存在</Text>
            <Text className="info-item">2. 再按邀请码查询，确认inviteCode字段是否正确</Text>
            <Text className="info-item">3. 测试云函数，确认加入房间逻辑是否正常</Text>
            <Text className="info-item">4. 列出所有房间，查看数据库整体状态</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
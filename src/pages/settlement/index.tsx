import { useState, useEffect } from 'react'
import Taro from '@tarojs/taro'
import { View, Text, Button, Image, ScrollView } from '@tarojs/components'
import { cloudGetUserRoom, cloudSettleRoom } from '@/apis/cloud'
import './index.scss'

interface Member {
  id: string
  openid?: string
  nickname?: string
  name?: string
  avatarUrl?: string
  balance?: number
}

interface SettlementResult {
  from: string
  fromName: string
  to: string
  toName: string
  amount: number
}

const SettlementPage = () => {
  const [roomInfo, setRoomInfo] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [settling, setSettling] = useState(false)
  const [settlementResults, setSettlementResults] = useState<SettlementResult[]>([])
  const [settled, setSettled] = useState(false)
  const [roomId, setRoomId] = useState('')
  
  // 统一的openid获取函数，确保在所有地方都使用相同的逻辑
  const getMemberOpenid = (member: Member) => {
    return member.openid || 
          (member as any).user?.wxOpenId || 
          (member as any).user?.openId || 
          (member as any).wxOpenId ||
          (member as any).openId ||
          (member as any).user?.openid ||
          member.id; // 最后的备用选项
  };

  // 统一的成员名称获取函数
  const getMemberName = (member: Member) => {
    return (member as any).name || 
          member.nickname || 
          (member as any).nickName || 
          '用户';
  };
  
  useEffect(() => {
    // 获取页面参数
    const instance = Taro.getCurrentInstance()
    const params = instance.router?.params || {}
    const currentRoomId = params.roomId || Taro.getStorageSync('roomId')
    
    if (currentRoomId) {
      setRoomId(currentRoomId)
      fetchRoomInfo(currentRoomId)
    } else {
      Taro.showToast({
        title: '房间信息获取失败',
        icon: 'error'
      })
      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    }
  }, [])
  
  const fetchRoomInfo = async (roomId: string) => {
    try {
      setLoading(true)
      console.log('获取房间信息:', roomId)
      
      const result = await cloudGetUserRoom()
      console.log('房间信息返回结果:', result)
      
      if (result && result.isInRoom && result.room) {
        setRoomInfo(result.room)
        if (result.room.isSettled) {
          setSettled(true)
          if (result.room.settlementResults) {
            setSettlementResults(result.room.settlementResults)
          }
        }
      } else {
        throw new Error('房间信息获取失败')
      }
    } catch (error) {
      console.error('获取房间信息失败:', error)
      Taro.showToast({
        title: '获取房间信息失败',
        icon: 'error'
      })
    } finally {
      setLoading(false)
    }
  }
  
  const handleSettle = async () => {
    try {
      // 先显示确认提示
      const { confirm } = await Taro.showModal({
        title: '确认结算',
        content: '结算后，所有成员积分将被记录并清零。此操作不可逆，确定要结算吗？',
        confirmText: '确定结算',
        cancelText: '取消'
      })
      
      if (!confirm) return
      
      setSettling(true)
      console.log('开始房间结算:', roomId)
      
      const result = await cloudSettleRoom(roomId)
      console.log('结算返回结果:', result)
      
      if (result && result.success) {
        setSettled(true)
        if (result.settlementResults) {
          setSettlementResults(result.settlementResults)
        }
        Taro.showToast({
          title: '结算成功',
          icon: 'success'
        })
      } else {
        throw new Error(result?.message || '结算失败')
      }
    } catch (error) {
      console.error('结算失败:', error)
      Taro.showToast({
        title: error.message || '结算失败',
        icon: 'error'
      })
    } finally {
      setSettling(false)
    }
  }
  
  const formatAmount = (amount: number) => {
    return amount >= 0 ? `+${amount}` : `${amount}`
  }
  
  const getScoreColor = (score: number) => {
    return score >= 0 ? '#4caf50' : '#f44336'
  }

  if (loading) {
    return (
      <View className='settlement-page'>
        <View className='loading-container'>
          <View className='loading-icon'>⏳</View>
          <Text className='loading-text'>加载房间信息中...</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='settlement-page'>
      <View className='settlement-header'>
        <Text className='settlement-title'>{roomInfo?.name || '房间'} - 最终结算</Text>
        <Text className='settlement-subtitle'>
          共 {roomInfo?.members?.length || 0} 名成员
        </Text>
      </View>
      
      <View className='members-section'>
        <Text className='section-title'>成员积分情况</Text>
        <ScrollView scrollX className='members-scroll'>
          {roomInfo?.members?.map((member: Member) => (
            <View 
              key={getMemberOpenid(member)} 
              className='member-card'
            >
              <Image 
                className='member-avatar'
                src={member.avatarUrl || ''}
                onError={() => console.log('头像加载失败')}
              />
              <Text className='member-name'>{getMemberName(member)}</Text>
              <Text 
                className='member-balance'
                style={{ color: getScoreColor(member.balance || 0) }}
              >
                {formatAmount(member.balance || 0)}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
      
      {settled ? (
        <View className='settlement-results'>
          <Text className='section-title'>结算明细</Text>
          
          {settlementResults.length === 0 ? (
            <View className='no-results'>
              <Text className='no-results-text'>积分已平衡，无需转账</Text>
            </View>
          ) : (
            <View className='results-list'>
              {settlementResults.map((result, index) => (
                <View key={index} className='result-item'>
                  <View className='result-users'>
                    <Text className='from-user'>{result.fromName}</Text>
                    <View className='transfer-arrow'>→</View>
                    <Text className='to-user'>{result.toName}</Text>
                  </View>
                  <Text 
                    className='transfer-amount'
                    style={{ color: '#4caf50' }}
                  >
                    {result.amount} 分
                  </Text>
                </View>
              ))}
            </View>
          )}
          
          <View className='settlement-note'>
            <Text className='note-text'>结算完成后，请按照上述结果进行线下转账</Text>
          </View>
        </View>
      ) : (
        <View className='settlement-actions'>
          <Button 
            className='settle-button'
            loading={settling}
            disabled={settling}
            onClick={handleSettle}
          >
            确认结算
          </Button>
          <Text className='settlement-warning'>
            注意：结算后所有成员积分将被记录并清零，此操作不可逆
          </Text>
        </View>
      )}
      
      <View className='back-section'>
        <Button 
          className='back-button'
          onClick={() => Taro.navigateBack()}
        >
          返回房间
        </Button>
      </View>
    </View>
  )
}

export default SettlementPage
import { useState, useEffect } from 'react'
import Taro from '@tarojs/taro'
import { View, Text, Button } from '@tarojs/components'
import { cloudGetUserStats } from '../../utils/cloud' // 更改导入路径
import './index.scss'

interface UserStats {
  openid: string
  nickname: string
  avatar?: string
  totalGames: number
  winRate: number
  maxWin: number
  maxLoss: number
  totalWinnings: number
  averageScore: number
  bestStreak: number
  currentStreak: number
}

const StatsPage = () => {
  const [stats, setStats] = useState<UserStats[]>([])
  const [loading, setLoading] = useState(true)
  const [roomId, setRoomId] = useState('')

  useEffect(() => {
    // 获取页面参数
    const instance = Taro.getCurrentInstance()
    const params = instance.router?.params || {}
    const currentRoomId = params.roomId || Taro.getStorageSync('roomId')
    
    if (currentRoomId) {
      setRoomId(currentRoomId)
      fetchStats(currentRoomId)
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

  const fetchStats = async (roomId: string) => {
    try {
      setLoading(true)
      console.log('获取房间统计数据:', roomId)
      
      const result = await cloudGetUserStats(roomId) // 使用新的云函数
      console.log('统计数据返回结果:', result)
      
      // 类型检查：确保result是对象且有success属性
      if (result && typeof result === 'object' && 'success' in result && result.success && 'stats' in result && result.stats) {
        setStats(result.stats)
      } else {
        throw new Error((result && typeof result === 'object' && 'message' in result && result.message) || '获取统计数据失败')
      }
    } catch (error: any) {
      console.error('获取统计数据失败:', error)
      Taro.showToast({
        title: error.message || '获取统计数据失败',
        icon: 'error'
      })
    } finally {
      setLoading(false)
    }
  }

  const formatWinRate = (rate: number) => {
    return `${(rate * 100).toFixed(1)}%`
  }

  const formatScore = (score: number) => {
    return score > 0 ? `+${score}` : `${score}`
  }

  const getScoreColor = (score: number) => {
    return score >= 0 ? '#4caf50' : '#f44336'
  }

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0: return '🥇'
      case 1: return '🥈'
      case 2: return '🥉'
      default: return `${index + 1}`
    }
  }

  if (loading) {
    return (
      <View className='stats-page'>
        <View className='loading-container'>
          <Text className='loading-text'>加载统计数据中...</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='stats-page'>
      <View className='stats-header'>
        <Text className='stats-title'>📊 分数统计</Text>
        <Text className='stats-subtitle'>房间成员表现统计</Text>
      </View>

      {stats.length === 0 ? (
        <View className='empty-stats'>
          <Text className='empty-text'>暂无统计数据</Text>
          <Text className='empty-desc'>开始游戏后将显示统计信息</Text>
        </View>
      ) : (
        <View className='stats-list'>
          {stats.map((stat, index) => (
            <View key={stat.openid} className='stats-card'>
              <View className='stats-rank'>
                <Text className='rank-icon'>{getRankIcon(index)}</Text>
              </View>
              
              <View className='stats-user'>
                <Text className='user-name'>{stat.nickname}</Text>
                <Text className='user-games'>{stat.totalGames} 局游戏</Text>
              </View>
              
              <View className='stats-data'>
                <View className='stats-row'>
                  <View className='stats-item'>
                    <Text className='stats-label'>胜率</Text>
                    <Text className='stats-value win-rate'>
                      {formatWinRate(stat.winRate)}
                    </Text>
                  </View>
                  
                  <View className='stats-item'>
                    <Text className='stats-label'>总积分</Text>
                    <Text 
                      className='stats-value total-score'
                      style={{ color: getScoreColor(stat.totalWinnings) }}
                    >
                      {formatScore(stat.totalWinnings)}
                    </Text>
                  </View>
                </View>
                
                <View className='stats-row'>
                  <View className='stats-item'>
                    <Text className='stats-label'>最大单局</Text>
                    <Text 
                      className='stats-value max-win'
                      style={{ color: getScoreColor(stat.maxWin) }}
                    >
                      {formatScore(stat.maxWin)}
                    </Text>
                  </View>
                  
                  <View className='stats-item'>
                    <Text className='stats-label'>最大输分</Text>
                    <Text 
                      className='stats-value max-loss'
                      style={{ color: getScoreColor(stat.maxLoss) }}
                    >
                      {formatScore(stat.maxLoss)}
                    </Text>
                  </View>
                </View>
                
                <View className='stats-row'>
                  <View className='stats-item'>
                    <Text className='stats-label'>平均分</Text>
                    <Text 
                      className='stats-value avg-score'
                      style={{ color: getScoreColor(stat.averageScore) }}
                    >
                      {formatScore(Math.round(stat.averageScore))}
                    </Text>
                  </View>
                  
                  <View className='stats-item'>
                    <Text className='stats-label'>连胜记录</Text>
                    <Text className='stats-value streak'>
                      {stat.bestStreak} 局
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
      
      <View className='stats-actions'>
        <Button 
          className='refresh-btn'
          onClick={() => fetchStats(roomId)}
        >
          🔄 刷新数据
        </Button>
        
        <Button 
          className='back-btn'
          onClick={() => Taro.navigateBack()}
        >
          返回房间
        </Button>
      </View>
    </View>
  )
}

export default StatsPage
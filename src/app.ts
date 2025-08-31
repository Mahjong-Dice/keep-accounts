import { Component } from 'react'
import Taro from '@tarojs/taro'

import type { PropsWithChildren } from 'react'

import './app.css'
import './styles/css/global.css'

class App extends Component<PropsWithChildren> {

  componentDidMount() {
    // 初始化云开发
    if (process.env.TARO_ENV === 'weapp') {
      try {
        Taro.cloud.init({
          env: 'cloud1-9gn8s6118b6fefca',
          traceUser: true
        })
        console.log('云开发初始化成功')
        
        // 只做基本检查，不做任何云函数调用
        this.basicStatusCheck()
      } catch (error) {
        console.error('云开发初始化失败:', error)
      }
    }
  }
  
  // 基础状态检查，不调用云函数
  basicStatusCheck() {
    try {
      const openid = Taro.getStorageSync('openid')
      const userInfo = Taro.getStorageSync('userInfo')
      
      console.log('应用启动 - 本地状态检查:', { 
        hasOpenid: !!openid, 
        hasUserInfo: !!userInfo,
        userName: userInfo?.name || userInfo?.nickName || '未设置'
      });
      
      // 只记录状态，不做任何云函数调用
      // 所有的用户信息获取都延迟到用户实际操作时进行
      
    } catch (error) {
      console.log('基础状态检查失败:', error);
      // 失败不影响正常流程
    }
  }

  componentDidShow() { }

  componentDidHide() { }

  // this.props.children 是将要会渲染的页面
  render() {
    return this.props.children
  }
}


export default App

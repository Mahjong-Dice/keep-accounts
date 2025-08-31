import {
  View,
  Text,
  Image,
  Button,
} from "@tarojs/components";
import Taro, { useShareAppMessage } from "@tarojs/taro";
import "@/styles/css/room.css";
import { useState, useCallback } from "react";
import { cloudGetUserRoom, cloudJoinRoom } from "@/apis/cloud";
import TransferModal from "@/components/TransferModal";
import MultiTransferModal from "@/components/MultiTransferModal";
import { Member } from "../../../types/global";
import HistoryOfTransfer from "@/components/HistoryOfTransfer";
import { useQuery } from "@/hooks/useQuery";

// 统一的openid获取函数，确保在所有地方都使用相同的逻辑
const getMemberOpenid = (member: Member) => {
  return (member as any).openid || 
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

const Index = () => {
  const roomId = Taro.getStorageSync("roomId");
  const [showShare, setShowShare] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [isPageActive, setIsPageActive] = useState(true);
  const [lastUserAction, setLastUserAction] = useState(Date.now());
  const [hasProcessedScene, setHasProcessedScene] = useState(false); // 是否已处理过扫码参数
  const currentOpenid = Taro.getStorageSync("openid"); // 获取当前用户openid
  
  // 模态框状态
  const [showTransfer, setShowTransfer] = useState(false);
  const [showMultiTransfer, setShowMultiTransfer] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  // 在 onLoad 生命周期中获取参数（特别是小程序码的scene参数）
  Taro.useLoad(async (options) => {
    console.log('🚀 房间页面加载，获取参数 - 版本: v10.0 iOS流程优化版:', options);
    console.log('🔍 参数详细分析:');
    console.log('  - scene:', options.scene, '（类型:', typeof options.scene, '）');
    console.log('  - roomId:', options.roomId, '（类型:', typeof options.roomId, '）');
    console.log('  - inviteCode:', options.inviteCode, '（类型:', typeof options.inviteCode, '）');
    console.log('  - from:', options.from);
    console.log('  - 参数类型:', typeof options);
    console.log('  - 参数数量:', Object.keys(options).length);
    console.log('  - 当前时间:', new Date().toLocaleString());
    console.log('  - 页面路径:', 'pages/room/index');
    
    // 🍎 iOS特殊处理：检测设备类型
    const systemInfo = Taro.getSystemInfoSync();
    const isIOS = systemInfo.platform === 'ios';
    console.log('📱 设备信息:', {
      platform: systemInfo.platform,
      isIOS: isIOS,
      version: systemInfo.version,
      SDKVersion: systemInfo.SDKVersion
    });
    
    // 检查是否有扫码参数
    const hasJoinParam = options.scene || options.roomId || options.inviteCode;
    
    // 重要：如果有扫码参数，先处理加入房间逻辑
    if (hasJoinParam && !hasProcessedScene) {
      console.log('🔄 检测到加入房间参数，优先处理扫码操作');
      try {
        // 优先处理扫码参数
        if (options.scene) {
          console.log('📱 检测到小程序码扫码进入，scene:', options.scene);
          await handleRoomJoinImmediate(options.scene, 'scene');
        } else if (options.roomId) {
          console.log('🔗 检测到分享链接进入，roomId:', options.roomId);
          await handleRoomJoinImmediate(options.roomId, 'roomId');
        }
      } catch (error) {
        console.error('扫码处理失败:', error);
      }
    }
    
    // iOS特殊处理：延迟获取参数
    if (isIOS && !hasProcessedScene) {
      console.log('🍎 检测到iOS设备，启用兼容性处理');
      
      // iOS设备延迟获取参数，因为iOS微信可能有参数传递延迟
      setTimeout(async () => {
        const instance = Taro.getCurrentInstance();
        const routerParams = instance?.router?.params || {};
        const pages = Taro.getCurrentPages();
        const currentPage = pages[pages.length - 1];
        const pageOptions = currentPage?.options || {};
        
        console.log('🍎 iOS延迟参数获取:', {
          original: options,
          routerParams: routerParams,
          pageOptions: pageOptions
        });
        
        // 合并所有可能的参数来源
        const mergedParams = {
          ...options,
          ...routerParams,
          ...pageOptions
        };
        
        console.log('🍎 iOS合并后参数:', mergedParams);
        
        // 检查合并后的参数
        const hasJoinParam = mergedParams.scene || mergedParams.roomId || mergedParams.inviteCode;
        if (hasJoinParam && !hasProcessedScene) {
          console.log('🍎 iOS设备检测到加入房间参数:', mergedParams);
          
          if (mergedParams.scene) {
            console.log('🍎 iOS设备检测到scene参数:', mergedParams.scene);
            await handleRoomJoinImmediate(mergedParams.scene, 'iOS-scene');
          } else if (mergedParams.roomId) {
            console.log('🍎 iOS设备检测到roomId参数:', mergedParams.roomId);
            await handleRoomJoinImmediate(mergedParams.roomId, 'iOS-roomId');
          }
        }
      }, 1000); // iOS延迟1秒获取参数
    }
    
    // 如果没有任何参数
    if (Object.keys(options).length === 0) {
      console.log('ℹ️ 无任何页面参数，正常进入房间页面');
    }
  });

  // 监听页面可见性变化（使用Taro的生命周期）
  Taro.useDidShow(() => {
    console.log('页面显示');
    setIsPageActive(true);
    setLastUserAction(Date.now());
    
    // iOS设备的額外检查：在页面显示时再次检查参数
    const systemInfo = Taro.getSystemInfoSync();
    if (systemInfo.platform === 'ios' && !hasProcessedScene) {
      console.log('🍎 iOS设备页面显示时的额外参数检查');
      
      setTimeout(async () => {
        const instance = Taro.getCurrentInstance();
        const routerParams = instance?.router?.params || {};
        const pages = Taro.getCurrentPages();
        const currentPage = pages[pages.length - 1];
        const pageOptions = currentPage?.options || {};
        
        console.log('🍎 iOS页面显示时参数检查:', {
          routerParams: routerParams,
          pageOptions: pageOptions,
          hasProcessedScene: hasProcessedScene
        });
        
        const scene = routerParams.scene || pageOptions.scene;
        const roomId = routerParams.roomId || pageOptions.roomId;
        
        if ((scene || roomId) && !hasProcessedScene) {
          console.log('🍎 iOS页面显示时检测到参数:', { scene, roomId });
          
          if (scene) {
            await handleRoomJoinImmediate(scene, 'iOS-didShow-scene');
          } else if (roomId) {
            await handleRoomJoinImmediate(roomId, 'iOS-didShow-roomId');
          }
        }
      }, 500); // iOS设备在页面显示后500ms再次检查
    }
  });
  
  Taro.useDidHide(() => {
    console.log('页面隐藏');
    setIsPageActive(false);
  });
  
  // 监听用户交互（点击事件）
  const handleUserAction = () => {
    setLastUserAction(Date.now());
  };
  
  // 动态轮询间隔策略
  const getPollingInterval = () => {
    const now = Date.now();
    const timeSinceLastAction = now - lastUserAction;
    
    if (!isPageActive) {
      return 120000; // 页面非活跃状态：2分钟
    } else if (timeSinceLastAction < 60000) {
      return 10000;  // 最近一分钟有交互：10秒
    } else if (timeSinceLastAction < 300000) {
      return 30000;  // 最近五分钟有交互：30秒
    } else {
      return 60000;  // 超过五分钟无交互：1分钟
    }
  };

  // 使用 useQuery 代替定时器
  const fetchRoom = useCallback(async () => {
    console.log('=== 开始获取房间信息 ===');
    const openid = Taro.getStorageSync("openid");
    console.log('当前用户openid:', openid);
    
    const res = await cloudGetUserRoom();
    console.log('房间信息返回结果:', res);

    if (!res || !res.isInRoom) {
      console.log('用户不在房间中，跳转到首页');
      Taro.reLaunch({
        url: "/pages/index/index",
      });
      throw new Error("找不到房间信息");
    }
    
    console.log('房间成员数据:', res.room?.members);
    console.log('=== 房间信息获取完成 ===');

    return res.room;
  }, []);

  const onSuccess = useCallback((room) => {
    // 云开发数据结构调整
    const roomData = room;
    if (roomData && roomData._id) {
      Taro.setStorageSync("roomId", roomData._id);
      Taro.setNavigationBarTitle({
        title: roomData.name,
      });
    }
    
    // 设置二维码URL，支持多种数据结构
    const qrUrl = roomData?.qrCodeUrl || roomData?.qr_code_url || roomData?.qrDataUrl;
    console.log('检测到的二维码URL:', qrUrl);
    
    if (qrUrl) {
      // 检查是否是真实的小程序码（base64数据）
      if (qrUrl.startsWith('data:image/png;base64,')) {
        console.log('检测到真实的小程序码base64数据');
        setQrDataUrl(qrUrl);
      }
      // 如果是小程序码标识，显示特殊样式的房间码
      else if (qrUrl.startsWith('miniprogram_qr_')) {
        const roomCode = roomData?.inviteCode || qrUrl.replace('miniprogram_qr_', '');
        console.log('检测到小程序码标识，房间码:', roomCode);
        // 设置特殊标识，前端显示时会识别
        setQrDataUrl(`MINIPROGRAM_CODE:${roomCode}`);
      }
      // 如果是占位符，生成简单的SVG二维码
      else if (qrUrl.startsWith('placeholder_qr_code_')) {
        const roomCode = roomData?.inviteCode || qrUrl.replace('placeholder_qr_code_', '');
        console.log('生成SVG二维码，房间码:', roomCode);
        // 微信小程序兼容的SVG二维码（不使用btoa函数）
        const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="white"/><g fill="black"><rect x="20" y="20" width="30" height="30"/><rect x="70" y="20" width="10" height="10"/><rect x="90" y="20" width="10" height="10"/><rect x="110" y="20" width="10" height="10"/><rect x="130" y="20" width="10" height="10"/><rect x="150" y="20" width="30" height="30"/><rect x="20" y="70" width="10" height="10"/><rect x="40" y="70" width="10" height="10"/><rect x="70" y="70" width="10" height="10"/><rect x="90" y="70" width="10" height="10"/><rect x="110" y="70" width="10" height="10"/><rect x="130" y="70" width="10" height="10"/><rect x="150" y="70" width="10" height="10"/><rect x="170" y="70" width="10" height="10"/><rect x="20" y="90" width="10" height="10"/><rect x="40" y="90" width="10" height="10"/><rect x="70" y="90" width="10" height="10"/><rect x="90" y="90" width="10" height="10"/><rect x="110" y="90" width="10" height="10"/><rect x="130" y="90" width="10" height="10"/><rect x="150" y="90" width="10" height="10"/><rect x="170" y="90" width="10" height="10"/><rect x="20" y="110" width="10" height="10"/><rect x="40" y="110" width="10" height="10"/><rect x="70" y="110" width="10" height="10"/><rect x="90" y="110" width="10" height="10"/><rect x="110" y="110" width="10" height="10"/><rect x="130" y="110" width="10" height="10"/><rect x="150" y="110" width="10" height="10"/><rect x="170" y="110" width="10" height="10"/><rect x="20" y="130" width="10" height="10"/><rect x="40" y="130" width="10" height="10"/><rect x="70" y="130" width="10" height="10"/><rect x="90" y="130" width="10" height="10"/><rect x="110" y="130" width="10" height="10"/><rect x="130" y="130" width="10" height="10"/><rect x="150" y="130" width="10" height="10"/><rect x="170" y="130" width="10" height="10"/><rect x="20" y="150" width="30" height="30"/><rect x="70" y="150" width="10" height="10"/><rect x="90" y="150" width="10" height="10"/><rect x="110" y="150" width="10" height="10"/><rect x="130" y="150" width="10" height="10"/><rect x="150" y="150" width="30" height="30"/></g><rect x="0" y="0" width="200" height="200" fill="none" stroke="#ddd" stroke-width="1"/><text x="100" y="15" text-anchor="middle" font-size="10" font-family="Arial" fill="#333">房间码: ${roomCode}</text></svg>`;
        const svgQr = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;
        console.log('生成的SVG二维码URL长度:', svgQr.length);
        setQrDataUrl(svgQr);
      } else {
        console.log('使用原始二维码URL:', qrUrl);
        setQrDataUrl(qrUrl);
      }
    } else {
      console.log('未找到二维码URL，使用默认生成');
      // 如果没有二维码URL，使用房间码生成简单二维码
      const roomCode = roomData?.inviteCode || roomData?._id?.slice(-6) || 'XXXXXX';
      const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="white"/><g fill="black"><rect x="20" y="20" width="30" height="30"/><rect x="70" y="20" width="10" height="10"/><rect x="90" y="20" width="10" height="10"/><rect x="110" y="20" width="10" height="10"/><rect x="130" y="20" width="10" height="10"/><rect x="150" y="20" width="30" height="30"/><rect x="20" y="70" width="10" height="10"/><rect x="40" y="70" width="10" height="10"/><rect x="70" y="70" width="10" height="10"/><rect x="90" y="70" width="10" height="10"/><rect x="110" y="70" width="10" height="10"/><rect x="130" y="70" width="10" height="10"/><rect x="150" y="70" width="10" height="10"/><rect x="170" y="70" width="10" height="10"/><rect x="20" y="90" width="10" height="10"/><rect x="40" y="90" width="10" height="10"/><rect x="70" y="90" width="10" height="10"/><rect x="90" y="90" width="10" height="10"/><rect x="110" y="90" width="10" height="10"/><rect x="130" y="90" width="10" height="10"/><rect x="150" y="90" width="10" height="10"/><rect x="170" y="90" width="10" height="10"/><rect x="20" y="110" width="10" height="10"/><rect x="40" y="110" width="10" height="10"/><rect x="70" y="110" width="10" height="10"/><rect x="90" y="90" width="10" height="10"/><rect x="110" y="110" width="10" height="10"/><rect x="130" y="110" width="10" height="10"/><rect x="150" y="110" width="10" height="10"/><rect x="170" y="110" width="10" height="10"/><rect x="20" y="130" width="10" height="10"/><rect x="40" y="130" width="10" height="10"/><rect x="70" y="130" width="10" height="10"/><rect x="90" y="130" width="10" height="10"/><rect x="110" y="130" width="10" height="10"/><rect x="130" y="130" width="10" height="10"/><rect x="150" y="130" width="10" height="10"/><rect x="170" y="130" width="10" height="10"/><rect x="20" y="150" width="30" height="30"/><rect x="70" y="150" width="10" height="10"/><rect x="90" y="150" width="10" height="10"/><rect x="110" y="150" width="10" height="10"/><rect x="130" y="150" width="10" height="10"/><rect x="150" y="150" width="30" height="30"/></g><rect x="0" y="0" width="200" height="200" fill="none" stroke="#ddd" stroke-width="1"/><text x="100" y="15" text-anchor="middle" font-size="10" font-family="Arial" fill="#333">房间码: ${roomCode}</text></svg>`;
      const svgQr = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;
      setQrDataUrl(svgQr);
    }
  }, []);

  const onError = useCallback((error) => {
    console.error("获取房间信息失败:", error);
    Taro.showToast({
      title: error?.message || "获取房间信息失败",
      icon: "none"
    });
  }, []);

  const onMaxErrorsReached = useCallback(() => {
    Taro.reLaunch({
      url: "/pages/index/index",
    });
  }, []);

  const {
    data: roomInfo,
    isLoading,
  } = useQuery({
    queryFn: fetchRoom,
    interval: getPollingInterval(), // 使用动态轮询间隔
    onSuccess,
    onError,
    onMaxErrorsReached
  });

  // 立即处理加入房间（扫码/分享进入时）
  const handleRoomJoinImmediate = async (joinRoomId, source) => {
    try {
      setHasProcessedScene(true); // 标记已处理，防止重复处理
      
      const systemInfo = Taro.getSystemInfoSync();
      const isIOSDevice = systemInfo.platform === 'ios';
      
      console.log('🎨 立即处理加入房间 - 版本: v10.0 简化参数处理版');
      console.log('  - 房间ID:', joinRoomId);
      console.log('  - 来源:', source);
      console.log('  - 设备类型:', systemInfo.platform);
      console.log('  - 是iOS设备:', isIOSDevice);
      console.log('  - 当前时间:', new Date().toLocaleString());
      console.log('  - 用户openid:', Taro.getStorageSync('openid'));
      
      // 设备提示前缀
      const devicePrefix = isIOSDevice ? '🍎 iOS设备' : '🤖 安卓设备';
      const sourceText = source.includes('iOS') ? 'iOS兼容扫码' : (source === 'scene' ? '扫码' : '分享');
      
      // ===== 简化的参数处理逻辑 =====
      // 1. 确保参数是字符串
      let sanitizedRoomId = String(joinRoomId || '').trim();
      console.log('  - 原始参数:', joinRoomId, '类型:', typeof joinRoomId);

      // 2. 简单参数提取 - 只检查最常见的场景
      // 检查是否包含scene=前缀
      if (sanitizedRoomId.includes('scene=')) {
        const sceneMatch = sanitizedRoomId.match(/scene=([A-Za-z0-9]+)/);
        if (sceneMatch && sceneMatch[1]) {
          sanitizedRoomId = sceneMatch[1];
          console.log('  - 参数处理：从scene参数中提取房间码:', sanitizedRoomId);
        }
      }
      
      // 3. 清除特殊字符 - 统一处理
      const originalRoomId = sanitizedRoomId;
      sanitizedRoomId = sanitizedRoomId.replace(/[^A-Za-z0-9]/g, '');
      if (originalRoomId !== sanitizedRoomId) {
        console.log('  - 参数处理：清除特殊字符，原始:', originalRoomId, '处理后:', sanitizedRoomId);
      }
      
      // 4. 检查标准房间号格式
      if (/^[2-9][A-Z0-9]{5}$/.test(sanitizedRoomId)) {
        console.log('  - 参数处理：检测到标准房间号格式:', sanitizedRoomId);
      }
      
      // 5. 长度检查和特殊处理 - 尝试找出标准格式房间号
      if (sanitizedRoomId.length > 6) {
        // 尝试在字符串中查找符合6位字母数字格式的部分
        const roomCodeMatch = sanitizedRoomId.match(/([A-Za-z0-9]{6})/);
        if (roomCodeMatch && roomCodeMatch[1]) {
          sanitizedRoomId = roomCodeMatch[1];
          console.log('  - 参数处理：从长字符串中提取房间码:', sanitizedRoomId);
        }
      }
      
      console.log('  - 最终处理后参数:', sanitizedRoomId);
      
      // 基本验证 - 放宽长度要求为至少4位
      if (!sanitizedRoomId || sanitizedRoomId.length < 4) {
        throw new Error('房间码格式不正确，请重新扫描或手动输入房间码');
      }
      
      // 显示加入房间确认
      const res = await Taro.showModal({
        title: '加入房间',
        content: `${devicePrefix} 检测到${sourceText}邀请\n房间码: ${sanitizedRoomId}\n\n是否要加入该房间？`,
        confirmText: '加入',
        cancelText: '取消'
      });
      
      if (res.confirm) {
        try {
          Taro.showLoading({ title: '加入房间中...' });
          
          console.log('🔄 调用云函数加入房间:', sanitizedRoomId);
          
          // 直接调用基础cloudJoinRoom API，避免使用组合API
          const joinResult = await cloudJoinRoom(sanitizedRoomId);
          
          console.log('加入房间结果:', joinResult);
          
          Taro.hideLoading();
          
          if (joinResult && joinResult.success) {
            Taro.showToast({
              title: joinResult.message || '加入房间成功',
              icon: 'success'
            });
            
            // 使用更可靠的页面重载方式
            setTimeout(() => {
              // 先清除所有状态标记
              setHasProcessedScene(false);
              
              // 如果返回了房间ID，先存储到本地
              if (joinResult.roomId) {
                Taro.setStorageSync("roomId", joinResult.roomId);
              }
              
              // 使用reLaunch强制刷新页面
              Taro.reLaunch({
                url: '/pages/room/index'
              });
            }, 1000);
          } else {
            throw new Error(joinResult?.message || '加入房间失败');
          }
          
        } catch (error) {
          Taro.hideLoading();
          console.error('加入房间失败详细信息:', {
            error: error,
            message: error.message,
            joinRoomId: sanitizedRoomId,
            originalRoomId: joinRoomId,
            source: source,
            isIOS: isIOSDevice,
            timestamp: new Date().toLocaleString(),
            userOpenid: Taro.getStorageSync('openid')
          });
          
          let errorMessage = '加入房间失败';
          let diagnosticInfo = '';
          
          if (error.message) {
            if (error.message.includes('房间不存在')) {
              errorMessage = '房间不存在或邀请码错误';
              diagnosticInfo = '\n\n请检查房间码是否正确，或者使用简化版测试页面尝试加入';
            } else if (error.message.includes('已在房间中')) {
              errorMessage = '您已在该房间中';
            } else {
              errorMessage = error.message;
            }
          }
          
          Taro.showModal({
            title: '加入房间失败',
            content: errorMessage + diagnosticInfo,
            success: () => {
              // 提示用户使用简化测试页面
              Taro.showModal({
                title: '使用简化测试',
                content: '是否前往简化版房间加入测试页面尝试解决问题？',
                confirmText: '前往测试页面',
                cancelText: '返回首页',
                success: (modalRes) => {
                  if (modalRes.confirm) {
                    Taro.navigateTo({
                      url: '/pages/debug/simple-room-join'
                    });
                  } else {
                    Taro.reLaunch({
                      url: '/pages/index/index'
                    });
                  }
                }
              });
            }
          });
        }
      } else {
        console.log('用户取消加入房间，保持当前页面');
        // 用户取消加入，保持在当前页面，但标记已处理过参数
      }
    } catch (error) {
      console.error('处理加入房间失败:', error);
      Taro.showModal({
        title: '处理失败',
        content: '房间加入处理过程中出现错误，是否前往简化版测试页面？',
        confirmText: '前往测试页面',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            Taro.navigateTo({
              url: '/pages/debug/simple-room-join'
            });
          }
        }
      });
    }
  };

  // 添加页面分享配置
  useShareAppMessage((res) => {
    console.log('=== 分享事件触发 ===');
    console.log('分享来源:', res?.from); // 'button' 或 'menu'
    console.log('分享目标:', res?.target); // 如果从按钮触发，会有target信息
    
    const roomCode = roomInfo?.inviteCode || roomInfo?.code || roomId?.slice(-6) || 'DEMO01';
    const roomName = roomInfo?.name || '多人记账房间';
    
    console.log('房间信息:', { roomCode, roomName });
    
    // 最简化的分享配置
    const shareConfig = {
      title: `邀请加入${roomName}`,
      path: `/pages/room/index?roomId=${roomCode}`
    };
    
    console.log('最终分享配置:', shareConfig);
    
    // 在分享发送时显示成功提示
    setTimeout(() => {
      console.log('分享配置已返回，等待用户操作...');
    }, 100);
    
    return shareConfig;
  });

  // 处理分享按钮点击
  const handleShareClick = () => {
    console.log('=== 分享按钮被点击 ===');
    const roomCode = roomInfo?.inviteCode || roomInfo?.code || roomId?.slice(-6) || 'XXXXXX';
    const roomName = roomInfo?.name || '多人记账房间';
    
    console.log('当前房间信息:', {
      roomCode,
      roomName,
      roomInfo: roomInfo
    });
    
    // 这里不需要额外处理，openType="share"会自动触发useShareAppMessage
    Taro.showToast({
      title: '准备分享...',
      icon: 'loading',
      duration: 1000
    });
  };

  // 添加分享到朋友圈的配置
  Taro.useShareTimeline(() => {
    console.log('=== 分享到朋友圈 ===');
    const roomCode = roomInfo?.inviteCode || roomInfo?.code || roomId?.slice(-6) || 'XXXXXX';
    const roomName = roomInfo?.name || '多人记账房间';
    
    return {
      title: `${roomName} - 房间码: ${roomCode}`,
      path: `/pages/room/index?roomId=${roomCode}`,
      imageUrl: ''
    };
  });

  return (
    <View className="room">
      {isLoading && !roomInfo ? (
        <View className="loading-container">
          <View style={{ 
            width: '140rpx', 
            height: '140rpx', 
            borderRadius: '50%',
            backgroundColor: '#4caf50',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '30rpx',
            boxShadow: '0 6rpx 20rpx rgba(76, 175, 80, 0.4)',
            animation: 'pulse 1.5s infinite ease-in-out',
            border: '6rpx solid #ffffff',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <Text style={{ fontSize: '56rpx', color: 'white', fontWeight: 'bold' }}>记</Text>
            {/* 添加内部光晕效果 */}
            <View style={{
              position: 'absolute',
              top: '-50%',
              left: '-50%',
              right: '-50%',
              bottom: '-50%',
              background: 'radial-gradient(circle, rgba(255,255,255,0.4) 0%, transparent 70%)',
              animation: 'rotate 3s linear infinite'
            }}></View>
          </View>
          <Text className="loading-text">房间信息加载中...</Text>
        </View>
      ) : (
        <>
          {/* 用户区域 - 横向并列排列在上方 */}
          <View className="user-area-horizontal">
            {roomInfo?.members?.map((member, index) => {
              const memberOpenid = getMemberOpenid(member);
              const memberName = getMemberName(member);
              const isCurrentUser = memberOpenid === currentOpenid;
              
              return (
                <View 
                  key={memberOpenid || member.id}
                  className={`user-item ${isCurrentUser ? 'current-user' : ''}`}
                  onClick={() => {
                    handleUserAction();
                    if (isCurrentUser) {
                      // 显示多人记分模态框
                      setShowMultiTransfer(true);
                      setShowTransfer(false);
                      setSelectedMember(null);
                      // 添加振动反馈
                      Taro.vibrateShort({ type: 'medium' });
                    } else {
                      // 显示单人记分模态框
                      setShowMultiTransfer(false);
                      setSelectedMember(member);
                      setShowTransfer(true);
                      // 添加振动反馈
                      Taro.vibrateShort();
                    }
                  }}
                  style={{
                    animationDelay: `${index * 0.1}s`
                  }}
                >
                  <Image 
                    className="user-avatar" 
                    src={member.avatarUrl} 
                    onError={() => {
                      console.log('头像加载失败，使用默认头像');
                    }}
                  />
                  <View className="user-info">
                    <Text className="user-name">{memberName}</Text>
                    <Text className="user-balance" style={{ color: member.balance >= 0 ? '#4caf50' : '#f44336' }}>
                      {member.balance || 0} <Text className="score-label">分</Text>
                    </Text>
                  </View>
                  {roomInfo?.ownerId === memberOpenid && (
                    <Text className="owner-tag">房主</Text>
                  )}
                </View>
              );
            })}
          </View>
          
          <View className="room-header">
            <Text className="room-title">{roomInfo?.name}</Text>
            <View className="room-info">
              <Text className="room-desc">
                <Text className="room-desc-label room-desc-id">ID</Text>
                {roomInfo?.inviteCode || roomInfo?.code || roomInfo?._id?.slice(-6)}
              </Text>
              <Text className="room-desc">
                <Text className="room-desc-label room-desc-count">人数</Text>
                {roomInfo?.members?.length}人
              </Text>
              <Text className="room-desc">
              <Text className="room-desc-label room-desc-time">创建</Text>
                {roomInfo?.createdAt ? new Date(roomInfo.createdAt).toLocaleDateString() : '未知'}
              </Text>
            </View>
          </View>
          <View className="room-body">
            <View className="room-body-header">
              <Text className="room-body-title">积分记录</Text>
              <View className="room-body-actions">
                <View className="refresh-button" onClick={() => {
                  // 添加刷新动作
                  Taro.showToast({
                    title: '刷新记录中...',
                    icon: 'loading',
                    duration: 1000
                  });
                  // 触发刷新操作
                  fetchRoom();
                }}>
                  <Text className="refresh-icon">🔄</Text>
                </View>
              </View>
            </View>
            <HistoryOfTransfer />
          </View>
          
          {/* 单人记分模态框 */}
          {showTransfer && selectedMember && (
            <TransferModal
              isOpen={showTransfer}
              onClose={() => setShowTransfer(false)}
              receiver={selectedMember}
            />
          )}
          
          {/* 多人记分模态框 */}
          {showMultiTransfer && (
            <MultiTransferModal
              isOpen={showMultiTransfer}
              onClose={() => setShowMultiTransfer(false)}
              members={roomInfo?.members || []}
              currentUserOpenid={currentOpenid}
            />
          )}
          <View className="room-actions">
            <Button className="share-room-button" onClick={() => {
                setShowShare(true);
                // 添加振动反馈
                Taro.vibrateShort();
              }}>
              <View className="button-content">
                <Text style={{ marginRight: '8rpx', fontSize: '28rpx' }}>🔗</Text>
                <Text>分享房间</Text>
              </View>
            </Button>
            
            <Button className="stats-room-button" onClick={() => {
                Taro.navigateTo({
                  url: `/pages/stats/index?roomId=${roomId}`
                });
                // 添加振动反馈
                Taro.vibrateShort();
              }}>
              <View className="button-content">
                <Text style={{ marginRight: '8rpx', fontSize: '28rpx' }}>📊</Text>
                <Text>分数统计</Text>
              </View>
            </Button>
            
            {roomInfo?.ownerId === currentOpenid && (
              <Button className="settlement-room-button" onClick={() => {
                  Taro.navigateTo({
                    url: `/pages/settlement/index?roomId=${roomId}`
                  });
                  // 添加振动反馈
                  Taro.vibrateShort();
                }}>
                <View className="button-content">
                  <Text style={{ marginRight: '8rpx', fontSize: '28rpx' }}>🧮</Text>
                  <Text>最终结算</Text>
                </View>
              </Button>
            )}
          </View>
          {showShare && (
            <View className="share-modal">
              <View className="share-content">
                <Text className="share-title">微信小程序分享邀请</Text>
                <Text className="share-room-id">房号：{roomInfo?.inviteCode || roomInfo?.code || roomId?.slice(-6)}</Text>
                {/* 模式提示 */}
                <Text style={{
                  fontSize: "22rpx",
                  color: "#666",
                  marginBottom: "24rpx",
                  textAlign: "center",
                  fontWeight: "500"
                }}>
                  {qrDataUrl.startsWith('data:image/png;base64,') ? 
                    '📄 真实小程序码 - 可直接扫码加入' : 
                    qrDataUrl.startsWith('MINIPROGRAM_CODE:') ? 
                    '🎉 微信分享模式 - 点击下方按钮分享' : 
                    '📱 扫码加入房间'
                  }
                </Text>
                <View className="qrcode-container">
                  {qrDataUrl ? (
                    // 检查是否是小程序码
                    qrDataUrl.startsWith('MINIPROGRAM_CODE:') ? (
                      <View style={{ 
                        width: "320rpx", 
                        height: "320rpx", 
                        display: "flex", 
                        flexDirection: "column",
                        alignItems: "center", 
                        justifyContent: "center", 
                        backgroundColor: "#f8f9fa",
                        borderRadius: "20rpx",
                        border: "4px solid #007aff",
                        padding: "36rpx",
                        boxShadow: "0 6px 16px rgba(0,123,255,0.2)",
                        position: "relative",
                        overflow: "hidden"
                      }}>
                        {/* 装饰元素 */}
                        <View style={{
                          position: "absolute",
                          top: "10rpx",
                          right: "10rpx",
                          width: "20rpx",
                          height: "20rpx",
                          borderRadius: "50%",
                          backgroundColor: "#007aff",
                          opacity: 0.3
                        }}></View>
                        <View style={{
                          position: "absolute",
                          bottom: "10rpx",
                          left: "10rpx",
                          width: "15rpx",
                          height: "15rpx",
                          borderRadius: "50%",
                          backgroundColor: "#007aff",
                          opacity: 0.3
                        }}></View>
                        {/* 微信图标 */}
                        <View style={{
                          width: "70rpx",
                          height: "70rpx",
                          backgroundColor: "#07C160",
                          borderRadius: "16rpx",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          marginBottom: "24rpx",
                          boxShadow: "0 4rpx 12rpx rgba(7, 193, 96, 0.3)"
                        }}>
                          <Text style={{ fontSize: "28rpx", color: "white", fontWeight: "bold" }}>微信</Text>
                        </View>
                        {/* 标题 */}
                        <Text style={{ 
                          fontSize: "32rpx", 
                          color: "#007aff", 
                          fontWeight: "bold",
                          marginBottom: "12rpx",
                          textAlign: "center"
                        }}>小程序分享</Text>
                        {/* 房间码 */}
                        <Text style={{ 
                          fontSize: "40rpx", 
                          color: "#333", 
                          fontWeight: "800",
                          marginBottom: "12rpx",
                          letterSpacing: "5rpx",
                          textShadow: "0 2rpx 4rpx rgba(0,0,0,0.1)"
                        }}>{qrDataUrl.replace('MINIPROGRAM_CODE:', '')}</Text>
                        {/* 提示 */}
                        <Text style={{ 
                          fontSize: "22rpx", 
                          color: "#666",
                          textAlign: "center",
                          lineHeight: "1.5",
                          marginTop: "10rpx"
                        }}>点击下方"分享给微信好友"按钮{"\n"}邀请好友加入房间</Text>
                      </View>
                    ) : (
                      <Image
                        src={qrDataUrl}
                        style={{ width: "320rpx", height: "320rpx", borderRadius: "16rpx" }}
                        onLoad={() => {
                          console.log('二维码加载成功:', qrDataUrl.substring(0, 50) + '...');
                        }}
                        onError={() => {
                          console.error('二维码加载失败:', qrDataUrl.substring(0, 50) + '...');
                          // 如果图片加载失败，显示备用内容
                          setQrDataUrl('');
                          Taro.showToast({
                            title: '二维码加载失败，请直接使用房间码',
                            icon: 'none'
                          });
                        }}
                      />
                    )
                  ) : (
                    <View style={{ 
                      width: "320rpx", 
                      height: "320rpx", 
                      display: "flex", 
                      flexDirection: "column",
                      alignItems: "center", 
                      justifyContent: "center", 
                      backgroundColor: "#f5f5f5",
                      borderRadius: "16rpx",
                      fontSize: "26rpx",
                      color: "#666",
                      border: "2px solid #ddd",
                      boxShadow: "0 4rpx 12rpx rgba(0,0,0,0.1)"
                    }}>
                      <Text style={{ marginBottom: "12rpx" }}>房间码</Text>
                      <Text style={{ fontSize: "36rpx", fontWeight: "800", color: "#333" }}>{roomInfo?.inviteCode || roomInfo?.code || roomId?.slice(-6) || 'XXXXXX'}</Text>
                      <Text style={{ marginTop: "12rpx", fontSize: "22rpx" }}>扫码加入</Text>
                    </View>
                  )}
                </View>
                <View className="share-buttons">
                  <Button 
                    openType="share" 
                    className="share-button"
                    onClick={handleShareClick}
                  >
                    分享给微信好友
                  </Button>
                  <Button
                    onClick={() => {
                      const roomCode = roomInfo?.inviteCode || roomInfo?.code || roomId?.slice(-6);
                      if (roomCode) {
                        Taro.setClipboardData({
                          data: roomCode,
                          success: () => {
                            Taro.showToast({
                              title: '房间号已复制',
                              icon: 'success'
                            });
                          }
                        });
                      }
                    }}
                    className="copy-button"
                  >
                    复制房间号
                  </Button>
                  <Button
                    onClick={() => setShowShare(false)}
                    className="close-button"
                  >
                    关闭
                  </Button>
                </View>
              </View>
            </View>
          )}
        </>
      )}
    </View>
  );
};

export default Index;

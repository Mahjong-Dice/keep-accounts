import { View, Text, Input, Button, Image } from "@tarojs/components";
import { useState } from "react";
import Taro from "@tarojs/taro";
import { Member } from "../../types/global";
import { cloudCreateTransaction } from "@/apis/cloud";
import "@/styles/css/transfer.css";

interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiver: Member;
}

const TransferModal = ({ isOpen, onClose, receiver }: TransferModalProps) => {
  const [amount, setAmount] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  console.log('=== TransferModal 组件初始化 ===');
  console.log('转账组件参数:', { isOpen, receiver });
  
  // 统一的openid获取函数，与房间页面保持一致，增强iOS兼容性
  const getReceiverOpenid = (receiver: Member) => {
    // iOS系统特殊处理 - 检查设备类型
    const systemInfo = Taro.getSystemInfoSync();
    const isIOS = systemInfo.platform === 'ios';
    
    if (isIOS) {
      console.log('🍎 iOS设备转账，特殊处理接收者信息:', receiver);
    }
    
    // 尝试各种可能的openid位置
    const possibleOpenid = (
      (receiver as any).openid || 
      (receiver as any).user?.wxOpenId || 
      (receiver as any).user?.openId || 
      (receiver as any).wxOpenId ||
      (receiver as any).openId ||
      (receiver as any).user?.openid ||
      receiver.id
    );
    
    console.log('获取到的接收者openid:', possibleOpenid);
    return possibleOpenid; // 返回找到的第一个非空值
  };
  
  // 防护机制：检查是否为自己给自己转账
  const currentOpenid = Taro.getStorageSync("openid");
  const receiverOpenid = getReceiverOpenid(receiver);
  
  console.log('TransferModal 身份验证:', {
    currentOpenid,
    receiverOpenid,
    receiverData: receiver
  });
  
  // 简化验证逻辑，只使用字符串比较
  const currentOpenidStr = String(currentOpenid || '').trim();
  const receiverOpenidStr = String(receiverOpenid || '').trim();
  
  const isSelfTransfer = currentOpenidStr === receiverOpenidStr && 
                        currentOpenidStr !== '' && 
                        receiverOpenidStr !== '';
  
  console.log('TransferModal 自转检查:', {
    currentOpenidStr,
    receiverOpenidStr,
    isSelfTransfer,
    hasBothValues: !!(currentOpenidStr && receiverOpenidStr)
  });
  
  // 如果是自己给自己记分，直接关闭并提示
  if (isOpen && isSelfTransfer) {
    console.error('❌ 错误：尝试为自己记分，自动关闭记分窗口');
    Taro.showToast({ 
      title: "不能给自己记分", 
      icon: "none" 
    });
    onClose();
    return null;
  }
  
  const handleConfirm = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Taro.showToast({ title: "请输入正确的分数", icon: "none" });
      return;
    }
    
    setIsSubmitting(true);
    try {
      const senderOpenid = Taro.getStorageSync("openid");
      
      // 检查设备类型
      const systemInfo = Taro.getSystemInfoSync();
      const isIOS = systemInfo.platform === 'ios';
      
      console.log('开始处理记分 - 版本: v2.0 (简化记分逻辑)');
      console.log('设备类型: ' + (isIOS ? '🍎 iOS设备' : '📱 非iOS设备'));
      
      // 获取接收者安全参数
      const receiverOpenid = getReceiverOpenid(receiver);
      
      // 获取接收者名称
      const receiverName = (receiver as any).name || 
                           receiver.nickname || 
                           (receiver as any).nickName || 
                           '用户';
      
      console.log('记分详细信息:', {
        发起者ID: senderOpenid,
        接收者ID: receiverOpenid,
        接收者名称: receiverName,
        分数: parseFloat(amount),
        设备类型: systemInfo.platform,
        是否iOS: isIOS,
        时间戳: new Date().toISOString()
      });
      
      if (!receiverOpenid) {
        throw new Error('无法获取接收者信息');
      }
      
      // 安全检查 - 防止自身记分
      const sanitizedSenderOpenid = String(senderOpenid || '').trim();
      const sanitizedReceiverOpenid = String(receiverOpenid || '').trim();
      
      if (sanitizedSenderOpenid === sanitizedReceiverOpenid && sanitizedSenderOpenid !== '') {
        console.error('检测到自身记分尝试');
        throw new Error('不能给自己记分');
      }
      
      // 实际分数转换
      const amountValue = parseFloat(parseFloat(amount).toFixed(2));
      if (isNaN(amountValue) || amountValue <= 0) {
        throw new Error('分数无效');
      }
      
      console.log('💰 准备调用记分API:', {
        receiverOpenid: sanitizedReceiverOpenid,
        amount: amountValue,
        desc: `记分给${receiverName}`
      });
      
      // 调用云开发记分API
      const result = await cloudCreateTransaction(
        sanitizedReceiverOpenid,
        amountValue,
        `记分给${receiverName}`
      );
      
      console.log('记分API调用结果:', result);
      
      Taro.showToast({ title: "记分成功", icon: "success" });
      setAmount(""); // 清空金额
      onClose();
      
      // 刷新页面显示最新状态
      setTimeout(() => {
        Taro.showLoading({ title: '刷新数据...' });
        Taro.reLaunch({
          url: '/pages/room/index',
          success: () => Taro.hideLoading()
        });
      }, 1000);
    } catch (error) {
      console.error("记分失败详细信息:", {
        error,
        errorMessage: error.message,
        amount,
        userOpenid: Taro.getStorageSync("openid"),
        deviceInfo: Taro.getSystemInfoSync(),
        timestamp: new Date().toISOString()
      });
      
      // 显示错误具体信息
      Taro.showModal({
        title: '记分失败',
        content: error.message || '记分处理过程中出现错误，请重试',
        showCancel: false,
        confirmText: '知道了'
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (!isOpen) return null;
  
  return (
    <View className="transfer-modal">
      <View className="transfer-content">
        <View className="transfer-header">
          <Text className="transfer-title">记分</Text>
          <Text className="transfer-close" onClick={onClose}>×</Text>
        </View>
        
        <View className="transfer-body">
          <View className="receiver-info">
            <Image className="receiver-avatar" src={receiver.avatarUrl} />
            <Text className="receiver-name">
              {(receiver as any).name || receiver.nickname || (receiver as any).nickName || '用户'}
            </Text>
          </View>
          
          <View className="amount-section">
            <Text className="amount-label">分数</Text>
            <View className="amount-input-container">
              <Text className="currency-symbol"></Text>
              <Input
                className="amount-input"
                type="digit"
                value={amount}
                onInput={(e) => setAmount(e.detail.value)}
                placeholder="请输入分数（必须为正数）"
              />
            </View>
          </View>
        </View>
        
        <View className="transfer-footer">
          <Button 
            className="cancel-button" 
            onClick={onClose}
            disabled={isSubmitting}
          >
            取消
          </Button>
          <Button 
            className="confirm-button"
            onClick={handleConfirm}
            loading={isSubmitting}
            disabled={isSubmitting || !amount || parseFloat(amount) <= 0}
          >
            确认记分
          </Button>
        </View>
      </View>
    </View>
  );
};

export default TransferModal; 
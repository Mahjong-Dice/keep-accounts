import { View, Text, Input, Button, Image, ScrollView } from "@tarojs/components";
import { useState, useEffect } from "react";
import Taro from "@tarojs/taro";
import { Member } from "../../types/global";
import { cloudCreateTransaction } from "@/apis/cloud";
import "@/styles/css/transfer.css";

interface MultiTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: Member[];
  currentUserOpenid: string;
}

const MultiTransferModal = ({ isOpen, onClose, members, currentUserOpenid }: MultiTransferModalProps) => {
  const [amount, setAmount] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<Record<string, boolean>>({});
  
  // 初始化时清空选择的成员
  useEffect(() => {
    if (isOpen) {
      setSelectedMembers({});
      setAmount("");
      setDescription("");
    }
  }, [isOpen]);
  
  // 获取成员ID的函数
  const getMemberOpenid = (member: Member) => {
    return (member as any).openid || 
           (member as any).user?.wxOpenId || 
           (member as any).user?.openId || 
           (member as any).wxOpenId ||
           (member as any).openId ||
           (member as any).user?.openid ||
           member.id;
  };
  
  // 获取成员名称的函数
  const getMemberName = (member: Member) => {
    return (member as any).name || 
           member.nickname || 
           (member as any).nickName || 
           '用户';
  };
  
  // 切换选择成员状态
  const toggleMemberSelection = (member: Member) => {
    const memberId = getMemberOpenid(member);
    setSelectedMembers(prev => ({
      ...prev,
      [memberId]: !prev[memberId]
    }));
  };
  
  // 计算选中的成员数量
  const selectedCount = Object.values(selectedMembers).filter(Boolean).length;
  
  // 检查是否所有成员都被选中
  const isAllSelected = members.filter(m => getMemberOpenid(m) !== currentUserOpenid).length === selectedCount;
  
  // 全选/取消全选
  const toggleSelectAll = () => {
    if (isAllSelected) {
      // 如果全部选中，则取消所有选择
      setSelectedMembers({});
    } else {
      // 否则全部选中(不包括自己)
      const newSelection: Record<string, boolean> = {};
      members.forEach(member => {
        const memberId = getMemberOpenid(member);
        if (memberId !== currentUserOpenid) {
          newSelection[memberId] = true;
        }
      });
      setSelectedMembers(newSelection);
    }
  };
  
  const handleConfirm = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Taro.showToast({ title: "请输入正确的金额", icon: "none" });
      return;
    }
    
    if (selectedCount === 0) {
      Taro.showToast({ title: "请选择至少一名成员", icon: "none" });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // 转换分数
      const amountValue = parseFloat(parseFloat(amount).toFixed(2));
      
      // 获取选中的成员
      const selectedMembersList = members.filter(member => {
        const memberId = getMemberOpenid(member);
        return selectedMembers[memberId] && memberId !== currentUserOpenid;
      });
      
      console.log('开始多人记分:', {
        选中成员数: selectedMembersList.length,
        每人分数: amountValue,
        描述: description
      });
      
      // 创建所有记分交易的Promise数组
      const transactionPromises = selectedMembersList.map(async member => {
        const receiverOpenid = getMemberOpenid(member);
        const receiverName = getMemberName(member);
        
        console.log(`准备给 ${receiverName}(${receiverOpenid}) 记分 ${amountValue}`);
        
        try {
          const result = await cloudCreateTransaction(
            receiverOpenid,
            amountValue,
            description || `给 ${receiverName} 的记分`
          );
          return { success: true, receiver: receiverName, result };
        } catch (error) {
          console.error(`给 ${receiverName} 记分失败:`, error);
          return { success: false, receiver: receiverName, error };
        }
      });
      
      // 执行所有记分
      const results = await Promise.all(transactionPromises);
      
      // 计算成功和失败的数量
      const successCount = results.filter(r => r.success).length;
      const failCount = results.length - successCount;
      
      if (failCount > 0) {
        // 有部分失败
        Taro.showModal({
          title: "记分部分成功",
          content: `成功: ${successCount}笔, 失败: ${failCount}笔`,
          showCancel: false
        });
      } else {
        // 全部成功
        Taro.showToast({ 
          title: `成功给${successCount}人记分`, 
          icon: "success"
        });
      }
      
      // 清空状态并关闭
      setAmount("");
      setDescription("");
      setSelectedMembers({});
      onClose();
      
      // 刷新页面
      setTimeout(() => {
        Taro.showLoading({ title: '刷新数据...' });
        Taro.reLaunch({
          url: '/pages/room/index',
          success: () => Taro.hideLoading()
        });
      }, 1000);
      
    } catch (error) {
      console.error("多人记分处理失败:", error);
      Taro.showModal({
        title: "记分失败",
        content: error.message || "处理记分时出错",
        showCancel: false
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (!isOpen) return null;
  
  return (
    <View className="transfer-modal multi-transfer-modal">
      <View className="transfer-content">
        <View className="transfer-header">
          <Text className="transfer-title">房间内多人记分</Text>
          <Text className="transfer-close" onClick={onClose}>×</Text>
        </View>
        
        <View className="transfer-body">
          <View className="amount-section">
            <Text className="amount-label">每人分数</Text>
            <View className="amount-input-container">
              <Text className="currency-symbol"></Text>
              <Input
                className="amount-input"
                type="digit"
                value={amount}
                onInput={(e) => setAmount(e.detail.value)}
                placeholder="请输入每人分数（必须为正数）"
              />
            </View>
          </View>
          
          <View className="description-section">
            <Text className="description-label">描述(选填)</Text>
            <Input
              className="description-input"
              value={description}
              onInput={(e) => setDescription(e.detail.value)}
              placeholder="输入分数描述，如：这局我输了"
            />
          </View>
          
          <View className="members-selection-header">
            <Text className="members-label">选择成员</Text>
            <Text className="select-all" onClick={toggleSelectAll}>
              {isAllSelected ? '取消全选' : '全选'}
            </Text>
          </View>
          
          <ScrollView scrollY className="members-list">
            {members.map(member => {
              const memberId = getMemberOpenid(member);
              // 不显示自己
              if (memberId === currentUserOpenid) return null;
              
              const isSelected = !!selectedMembers[memberId];
              
              return (
                <View 
                  key={memberId} 
                  className={`member-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleMemberSelection(member)}
                >
                  <View className="member-checkbox">
                    {isSelected && <View className="checkbox-inner" />}
                  </View>
                  <Image 
                    className="member-avatar" 
                    src={member.avatarUrl} 
                    onError={() => {
                      console.log('成员头像加载失败:', memberId);
                    }}
                  />
                  <Text className="member-name">
                    {getMemberName(member)}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
          
          <View className="selection-summary">
            已选择 {selectedCount} 人，总计 {amount ? (parseFloat(amount) * selectedCount).toFixed(2) : '0.00'}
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
            disabled={isSubmitting || !amount || parseFloat(amount) <= 0 || selectedCount === 0}
          >
            确认记分
          </Button>
        </View>
      </View>
    </View>
  );
};

export default MultiTransferModal;
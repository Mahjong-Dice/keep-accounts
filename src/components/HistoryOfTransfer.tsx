import { View, Text, ScrollView } from "@tarojs/components";
import { memo, useCallback } from "react";
import Taro from "@tarojs/taro";
import { cloudGetTransactions } from "@/utils/cloud"; // 更改导入路径
import "@/styles/css/historyTransfer.css";
import { useQuery } from "@/hooks/useQuery";

interface Transaction {
    _id: string;
    amount: number;
    createTime: string;
    senderOpenid: string;
    receiverOpenid: string;
    description?: string;
    senderName?: string; // 添加发送者名称
    receiverName?: string; // 添加接收者名称
    [key: string]: any; // 添加索引签名以兼容云开发数据库返回的其他字段
}

const HistoryOfTransfer = () => {
    const fetchTransactions = useCallback(async (): Promise<Transaction[]> => {
        const roomId = Taro.getStorageSync("roomId");
        if (!roomId) {
            Taro.showToast({ title: "找不到房间信息", icon: "none" });
            throw new Error("找不到房间信息");
        }

        const result = await cloudGetTransactions(roomId); // 使用新的云函数
        console.log('获取到的交易记录:', result);
        
        // 类型守卫函数，检查对象是否具有指定属性
        const hasProperty = <T extends object>(obj: any, prop: keyof T): obj is T => {
            return typeof obj === 'object' && obj !== null && prop in obj;
        };
        
        // 确保 result 是对象且有 result 属性
        if (!hasProperty<{ result: any }>(result, 'result')) {
            throw new Error("获取积分记录失败：返回数据格式错误");
        }
        
        const resultData = result.result;
        
        // 确保 resultData 是对象
        if (typeof resultData !== 'object' || resultData === null) {
            throw new Error("获取积分记录失败：返回数据格式错误");
        }
        
        // 类型断言，确保 TypeScript 知道 resultData 有 success 属性
        const data = resultData as { success: boolean; message?: string; data?: any[] };
        
        if (!data.success) {
            const errorMessage = data.message || "获取积分记录失败";
            throw new Error(errorMessage);
        }
        
        // 确保 data.data 存在且为数组
        if (data.data && Array.isArray(data.data)) {
            return data.data;
        } else {
            console.warn('交易记录数据格式不正确:', data);
            return [];
        }
    }, []);

    const onError = useCallback((error: any) => {
        console.error("获取积分记录失败:", error);
        // Taro.showToast({ title: error?.message || "获取积分记录失败", icon: "none" });
    }, []);

    const { 
        data: transactions = [], 
        isLoading, 
        isError 
    } = useQuery<Transaction[]>({
        queryFn: fetchTransactions,
        interval: 2000,
        onError
    });

    // 格式化日期时间
    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return `${date.getMonth() + 1}月${date.getDate()}日 ${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    };

    return (
        <View className="history-container">
            <View className="history-header">
                <Text className="history-title">积分记录</Text>
                {transactions.length > 0 && (
                    <Text className="history-count">{transactions.length} 笔</Text>
                )}
            </View>

            {isLoading ? (
                <View className="loading-text">
                    <View className="loading-spinner"></View>
                    加载积分记录中...
                </View>
            ) : isError ? (
                <View className="error-text">
                    <View className="error-icon">⚠️</View>
                    加载积分记录失败
                    <Text className="error-tip">请检查网络连接或稍后重试</Text>
                </View>
            ) : transactions.length === 0 ? (
                <View className="empty-text">
                    <View className="empty-icon">💸</View>
                    暂无积分记录
                    <Text className="empty-tip">点击成员头像可以进行记分操作</Text>
                </View>
            ) : (
                <ScrollView className="transaction-list" scrollY style={{ maxHeight: "400px" }} enableBackToTop showScrollbar>
                    {transactions.map(transaction => (
                        <View key={transaction._id} className="transaction-item">
                            <View className="transaction-main">
                                <View className="transaction-icon">
                                    <Text className="transaction-icon-text">💸</Text>
                                </View>
                                <View className="transaction-info">
                                    <Text className="transaction-names">
                                        {transaction.senderName || '用户'} → {transaction.receiverName || '用户'}
                                    </Text>
                                    <Text 
                                        className="transaction-amount"
                                        style={{ color: transaction.amount > 0 ? '#4caf50' : '#f44336' }}
                                    >
                                        {transaction.amount > 0 ? '+' : ''}{transaction.amount}
                                    </Text>
                                </View>
                            </View>
                            <View className="transaction-footer">
                                <Text className="transaction-time">{formatDate(transaction.createTime)}</Text>
                                {transaction.description && (
                                    <Text className="transaction-desc">"{transaction.description}"</Text>
                                )}
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}
        </View>
    );
};

export default memo(HistoryOfTransfer);
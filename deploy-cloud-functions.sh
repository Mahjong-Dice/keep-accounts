#!/bin/bash

# 云函数部署脚本
echo "🚀 开始部署云函数..."

# 进入项目目录
cd /Users/liuliping/Documents/打牌记账/keep-accounts

# 部署 createRoom 云函数
echo "📦 正在部署 createRoom 云函数..."
cd cloudfunctions/createRoom
npm install
cd ../..

# 部署 joinRoom 云函数
echo "📦 正在部署 joinRoom 云函数..."
cd cloudfunctions/joinRoom
npm install
cd ../..

# 部署 debugIOS 云函数
echo "📦 正在部署 debugIOS 云函数..."
cd cloudfunctions/debugIOS
npm install
cd ../..

# 部署 getUserInfo 云函数（重点更新）
echo "📦 正在部署 getUserInfo 云函数..."
cd cloudfunctions/getUserInfo
npm install
cd ../..

# 部署 createTransaction 云函数
echo "📦 正在部署 createTransaction 云函数..."
cd cloudfunctions/createTransaction
npm install
cd ../..

echo "✅ 所有云函数依赖安装完成"

echo "📝 请在微信开发者工具中执行以下操作："
echo "1. 右键点击 cloudfunctions 目录"
echo "2. 选择「上传并部署：云端安装依赖」"
echo "3. 等待部署完成"
echo "4. 部署完成后，可以在特定房间测试页面验证功能"

echo "💡 部署验证提示："
echo "- 在云函数日志中查找版本标识确认代码已部署"
echo "- 使用特定房间测试页面 (2YGK33) 验证修复效果"
echo "- iOS设备用户可使用调试页面验证参数处理"
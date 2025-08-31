#!/bin/bash

# 简化版云函数部署脚本 - 避免卡死问题
echo "🚀 开始准备云函数部署..."

# 进入项目目录
cd /Users/liuliping/Documents/打牌记账/keep-accounts

# 准备 getUserInfo 云函数（重点更新）
echo "📦 正在准备 getUserInfo 云函数..."
cd cloudfunctions/getUserInfo
npm install
cd ../..

echo "✅ getUserInfo 云函数依赖安装完成"

echo "📝 请在微信开发者工具中执行以下操作："
echo "1. 右键点击 cloudfunctions/getUserInfo 目录"
echo "2. 选择「上传并部署：云端安装依赖」"
echo "3. 等待部署完成"
echo "4. 部署完成后，打开小程序，测试微信信息同步功能是否正常"
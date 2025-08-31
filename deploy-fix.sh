#!/bin/bash

# 云函数修复与部署脚本 v2.0
echo "🚀 开始修复并部署云函数..."

# 进入项目目录
cd /Users/liuliping/Documents/打牌记账/keep-accounts

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 部署云函数并安装依赖
deploy_cloud_function() {
  local function_name=$1
  echo -e "${BLUE}📦 准备部署云函数: ${function_name}${NC}"
  
  # 检查目录是否存在
  if [ ! -d "./cloudfunctions/${function_name}" ]; then
    echo -e "${RED}❌ 云函数目录不存在: ${function_name}${NC}"
    return 1
  fi
  
  # 进入云函数目录
  cd ./cloudfunctions/${function_name}
  
  # 安装依赖
  echo -e "${YELLOW}⬇️ 安装依赖...${NC}"
  npm install
  
  if [ $? -ne 0 ]; then
    echo -e "${RED}❌ 依赖安装失败: ${function_name}${NC}"
    cd ../..
    return 1
  fi
  
  cd ../..
  echo -e "${GREEN}✅ 依赖安装成功: ${function_name}${NC}"
  return 0
}

# 部署所有主要云函数
echo -e "${BLUE}=== 开始部署主要云函数 ===${NC}"
deploy_cloud_function "createRoom" 
deploy_cloud_function "joinRoom"
deploy_cloud_function "debugIOS"
deploy_cloud_function "getUserInfo"
deploy_cloud_function "createTransaction"
deploy_cloud_function "healthCheck"

echo -e "${GREEN}✅ 所有云函数依赖安装完成${NC}"

echo -e "${YELLOW}📝 请在微信开发者工具中执行以下操作：${NC}"
echo -e "1. 右键点击 cloudfunctions 目录"
echo -e "2. 选择「上传并部署：云端安装依赖」"
echo -e "3. 等待部署完成"
echo -e "4. 部署完成后，可以使用调试页面验证功能"

echo -e "${YELLOW}💡 部署验证提示：${NC}"
echo -e "- 使用「简化版房间加入测试」(/pages/debug/simple-room-join) 验证加入功能"
echo -e "- 使用「云函数状态检查」(/pages/debug/cloud-function-status) 验证云函数部署"

echo -e "${GREEN}🎉 脚本执行完成!${NC}"
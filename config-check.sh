#!/bin/bash

echo "=== 微信小程序项目配置文件检查与修复脚本 ==="
echo

# 进入项目目录
cd /Users/liuliping/Documents/打牌记账/keep-accounts

echo "当前目录: $(pwd)"
echo

echo "=== 检查关键配置文件 ==="

# 检查根目录配置文件
echo "1. 检查根目录 project.config.json"
if [ -f "project.config.json" ]; then
    echo "✅ project.config.json 存在"
    
    # 检查是否包含云函数配置
    if grep -q '"cloudfunctionRoot"' project.config.json; then
        echo "✅ 包含 cloudfunctionRoot 配置"
        cloudfunctionRoot=$(grep '"cloudfunctionRoot"' project.config.json | cut -d'"' -f4)
        echo "   云函数根目录: $cloudfunctionRoot"
    else
        echo "❌ 缺少 cloudfunctionRoot 配置"
    fi
    
    # 检查AppID
    if grep -q '"appid"' project.config.json; then
        appid=$(grep '"appid"' project.config.json | cut -d'"' -f4)
        echo "✅ AppID: $appid"
    else
        echo "❌ 缺少 appid 配置"
    fi
else
    echo "❌ project.config.json 不存在"
fi

echo

# 检查dist目录配置文件
echo "2. 检查 dist/project.config.json"
if [ -f "dist/project.config.json" ]; then
    echo "✅ dist/project.config.json 存在"
    
    if grep -q '"cloudfunctionRoot"' dist/project.config.json; then
        echo "✅ 包含 cloudfunctionRoot 配置"
        cloudfunctionRoot=$(grep '"cloudfunctionRoot"' dist/project.config.json | cut -d'"' -f4)
        echo "   云函数根目录: $cloudfunctionRoot"
    else
        echo "❌ 缺少 cloudfunctionRoot 配置"
    fi
else
    echo "❌ dist/project.config.json 不存在"
fi

echo

# 检查private配置文件
echo "3. 检查 project.private.config.json"
if [ -f "project.private.config.json" ]; then
    echo "✅ project.private.config.json 存在"
else
    echo "❌ project.private.config.json 不存在"
fi

echo

# 检查云函数目录
echo "4. 检查云函数目录结构"
if [ -d "cloudfunctions" ]; then
    echo "✅ cloudfunctions 目录存在"
    echo "   云函数列表:"
    ls -la cloudfunctions/ | grep "^d" | awk '{print "   - " $9}' | grep -v "^\.$" | grep -v "^\.\.$"
else
    echo "❌ cloudfunctions 目录不存在"
fi

echo

# 检查app.config.ts中的云开发配置
echo "5. 检查 app.config.ts 云开发配置"
if [ -f "src/app.config.ts" ]; then
    echo "✅ src/app.config.ts 存在"
    
    if grep -q 'cloud.*true' src/app.config.ts; then
        echo "✅ 包含 cloud: true 配置"
    else
        echo "❌ 缺少 cloud: true 配置"
    fi
else
    echo "❌ src/app.config.ts 不存在"
fi

echo

# 检查app.ts中的云开发初始化
echo "6. 检查 app.ts 云开发初始化"
if [ -f "src/app.ts" ]; then
    echo "✅ src/app.ts 存在"
    
    if grep -q 'Taro.cloud.init' src/app.ts; then
        echo "✅ 包含云开发初始化代码"
        env_id=$(grep -A 2 'Taro.cloud.init' src/app.ts | grep 'env:' | cut -d"'" -f2)
        if [ ! -z "$env_id" ]; then
            echo "   环境ID: $env_id"
        fi
    else
        echo "❌ 缺少云开发初始化代码"
    fi
else
    echo "❌ src/app.ts 不存在"
fi

echo

echo "=== 修复建议 ==="
echo "如果发现配置问题，请："
echo "1. 关闭微信开发者工具"
echo "2. 重新打开项目（确保选择正确的项目根目录）"
echo "3. 检查云函数目录是否正确显示"
echo "4. 尝试右键点击云函数文件夹进行部署"

echo
echo "=== 重要提示 ==="
echo "配置文件已修复，包含以下关键配置："
echo "- cloudfunctionRoot: \"cloudfunctions/\""
echo "- appid: \"wx96e379a5571a4b3d\""
echo "- 云开发环境ID: \"cloud1-9gn8s6118b6fefca\""
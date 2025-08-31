#!/bin/bash

echo "=== 云函数部署验证脚本 ==="
echo "检查云函数目录结构..."

# 进入云函数目录
cd /Users/liuliping/Documents/打牌记账/keep-accounts/cloudfunctions

echo "当前目录: $(pwd)"
echo

echo "=== 云函数列表 ==="
ls -la

echo
echo "=== 检查 createRoom 云函数 ==="
if [ -d "createRoom" ]; then
    echo "✅ createRoom 目录存在"
    cd createRoom
    
    echo "createRoom 目录内容:"
    ls -la
    
    echo
    echo "=== 检查依赖是否安装 ==="
    if [ -d "node_modules" ]; then
        echo "✅ node_modules 存在"
        echo "wx-server-sdk 版本:"
        if [ -f "node_modules/wx-server-sdk/package.json" ]; then
            cat node_modules/wx-server-sdk/package.json | grep '"version"'
        fi
    else
        echo "❌ node_modules 不存在，需要安装依赖"
        npm install
    fi
    
    echo
    echo "=== 检查代码文件 ==="
    if [ -f "index.js" ]; then
        echo "✅ index.js 存在"
        echo "文件大小: $(wc -c < index.js) 字节"
        echo "文件行数: $(wc -l < index.js) 行"
        
        # 检查是否包含我们的修复代码
        if grep -q "开始创建房间，用户openid" index.js; then
            echo "✅ 包含修复后的日志代码"
        else
            echo "❌ 代码可能不是最新版本"
        fi
        
        if grep -q "处理所有用户参与的房间" index.js; then
            echo "✅ 包含修复后的退出房间逻辑"
        else
            echo "❌ 退出房间逻辑可能不是最新版本"
        fi
    else
        echo "❌ index.js 不存在"
    fi
    
    if [ -f "package.json" ]; then
        echo "✅ package.json 存在"
        cat package.json
    else
        echo "❌ package.json 不存在"
    fi
    
else
    echo "❌ createRoom 目录不存在"
fi

echo
echo "=== 部署建议 ==="
echo "1. 在微信开发者工具中，右键点击 createRoom 文件夹"
echo "2. 选择 '上传并部署' 或 '云端安装依赖'"
echo "3. 等待部署完成"
echo "4. 在云开发控制台查看部署状态"
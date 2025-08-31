#!/bin/bash

# 云函数配置检查脚本
echo "🔧 云函数配置状态检查"
echo "===================="

# 检查项目基本信息
echo
echo "📁 项目信息:"
echo "项目路径: $(pwd)"
echo "项目名称: $(cat project.config.json | grep -o '"projectname": "[^"]*"' | cut -d'"' -f4)"
echo "AppID: $(cat project.config.json | grep -o '"appid": "[^"]*"' | cut -d'"' -f4)"

echo
echo "🌐 云函数目录检查:"
if [ -d "cloudfunctions" ]; then
    echo "✅ cloudfunctions 目录存在"
    echo "云函数列表:"
    ls -la cloudfunctions/ | grep "^d" | awk '{print "  - " $9}'
else
    echo "❌ cloudfunctions 目录不存在"
    exit 1
fi

echo
echo "🔍 createRoom 云函数检查:"
if [ -d "cloudfunctions/createRoom" ]; then
    echo "✅ createRoom 目录存在"
    
    cd cloudfunctions/createRoom
    echo
    echo "📦 依赖检查:"
    if [ -f "package.json" ]; then
        echo "✅ package.json 存在"
        echo "依赖列表:"
        cat package.json | grep -A 10 '"dependencies"' | grep -v '"dependencies"' | grep -v '^}' | sed 's/^/  /'
        
        if [ -d "node_modules" ]; then
            echo "✅ node_modules 目录存在"
            echo "wx-server-sdk 版本: $(cat node_modules/wx-server-sdk/package.json 2>/dev/null | grep '"version"' | cut -d'"' -f4 || echo '未找到')"
            echo "axios 版本: $(cat node_modules/axios/package.json 2>/dev/null | grep '"version"' | cut -d'"' -f4 || echo '未找到')"
        else
            echo "⚠️  node_modules 目录不存在，需要安装依赖"
        fi
    else
        echo "❌ package.json 不存在"
    fi
    
    echo
    echo "📝 代码文件检查:"
    if [ -f "index.js" ]; then
        echo "✅ index.js 存在"
        echo "文件大小: $(wc -c < index.js) 字节"
        echo "文件行数: $(wc -l < index.js) 行"
        
        echo
        echo "🔑 配置检查:"
        if grep -q "WECHAT_APPID.*wx96e379a5571a4b3d" index.js; then
            echo "✅ APPID 配置正确"
        else
            echo "⚠️  APPID 配置需要检查"
        fi
        
        if grep -q "process.env.WECHAT_SECRET" index.js; then
            echo "✅ SECRET 环境变量配置正确"
        else
            echo "❌ SECRET 环境变量配置缺失"
        fi
        
        echo
        echo "🔧 功能检查:"
        if grep -q "generateWxaCode" index.js; then
            echo "✅ 小程序码生成功能存在"
        else
            echo "❌ 小程序码生成功能缺失"
        fi
        
        if grep -q "开始创建房间" index.js; then
            echo "✅ 创建房间日志功能存在"
        else
            echo "⚠️  创建房间日志可能需要更新"
        fi
        
        if grep -q "处理所有用户参与的房间" index.js; then
            echo "✅ 退出房间逻辑存在"
        else
            echo "⚠️  退出房间逻辑可能需要更新"
        fi
        
    else
        echo "❌ index.js 不存在"
    fi
    
    cd ../..
else
    echo "❌ createRoom 目录不存在"
fi

echo
echo "🚀 部署建议:"
echo "1. 在微信开发者工具中打开项目"
echo "2. 打开 '云开发' 控制台"
echo "3. 检查环境变量中是否设置了 WECHAT_SECRET"
echo "4. 右键点击 createRoom 文件夹 → '上传并部署：云端安装依赖'"
echo "5. 查看部署日志确认成功"

echo
echo "🔐 Secret 配置检查清单:"
echo "□ 登录微信公众平台 (mp.weixin.qq.com)"
echo "□ 进入小程序后台"
echo "□ 设置 → 开发设置 → AppSecret → 重置"
echo "□ 复制新的 Secret"
echo "□ 在云开发控制台 → 环境 → 环境变量 → 添加 WECHAT_SECRET"

echo
echo "✅ 检查完成！"
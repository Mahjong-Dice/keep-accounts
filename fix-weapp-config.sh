#!/bin/bash

# 微信小程序配置修复脚本
echo "开始修复微信小程序配置..."

# 检查 dist 目录
if [ ! -d "dist" ]; then
    echo "错误：dist 目录不存在"
    exit 1
fi

# 检查必要文件
echo "检查必要文件..."
for file in "dist/app.json" "dist/app.js" "dist/project.config.json"; do
    if [ ! -f "$file" ]; then
        echo "错误：$file 不存在"
        exit 1
    else
        echo "✓ $file 存在"
    fi
done

# 检查云函数目录
if [ ! -d "dist/cloudfunctions" ]; then
    echo "错误：dist/cloudfunctions 目录不存在"
    echo "正在复制云函数..."
    cp -r cloudfunctions dist/
    echo "✓ 云函数已复制"
else
    echo "✓ dist/cloudfunctions 存在"
fi

# 验证 project.config.json 配置
echo "验证 project.config.json 配置..."
miniprogramRoot=$(grep -o '"miniprogramRoot": "[^"]*"' dist/project.config.json | cut -d'"' -f4)
if [ "$miniprogramRoot" = "./" ]; then
    echo "✓ miniprogramRoot 配置正确: $miniprogramRoot"
else
    echo "⚠️  修复 miniprogramRoot 配置..."
    sed -i '' 's/"miniprogramRoot": "[^"]*"/"miniprogramRoot": ".\/"/' dist/project.config.json
    echo "✓ miniprogramRoot 已修复为 './' "
fi

cloudfunctionRoot=$(grep -o '"cloudfunctionRoot": "[^"]*"' dist/project.config.json | cut -d'"' -f4)
if [ "$cloudfunctionRoot" = "cloudfunctions/" ]; then
    echo "✓ cloudfunctionRoot 配置正确: $cloudfunctionRoot"
else
    echo "⚠️  cloudfunctionRoot 配置可能有问题: $cloudfunctionRoot"
fi

echo ""
echo "修复完成！现在可以在微信开发者工具中:"
echo "1. 关闭项目"
echo "2. 重新打开项目，选择 keep-accounts/dist 目录"
echo "3. 或者直接刷新项目"
echo ""
echo "如果问题持续存在，请检查:"
echo "- 微信开发者工具是否是最新版本"
echo "- 是否正确选择了 dist 目录作为项目根目录"
echo "- 云开发环境是否正确配置"
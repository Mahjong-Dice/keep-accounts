#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// 项目根目录
const projectRoot = path.resolve(__dirname, '..');

// 样式文件目录
const stylesDir = path.join(projectRoot, 'src', 'styles', 'css');

// 需要检查的样式文件
const styleFiles = [
  'room.css',
  'historyTransfer.css',
  'transfer.css',
  'home.css',
  'profile.css',
  'global.css'
];

// 优化规则
const optimizationRules = [
  {
    name: '移除重复的动画定义',
    pattern: /@keyframes\s+\w+[\s\S]*?@keyframes/g,
    fix: (content) => {
      const keyframes = {};
      return content.replace(/@keyframes\s+(\w+)[\s\S]*?\}/g, (match, name) => {
        if (keyframes[name]) {
          return ''; // 移除重复的keyframes
        }
        keyframes[name] = true;
        return match;
      });
    }
  },
  {
    name: '优化颜色值',
    pattern: /#([a-fA-F0-9])\1([a-fA-F0-9])\2([a-fA-F0-9])\3/g,
    fix: (content) => {
      return content.replace(/#([a-fA-F0-9])\1([a-fA-F0-9])\2([a-fA-F0-9])\3/g, (match, r, g, b) => {
        return `#${r}${g}${b}`;
      });
    }
  },
  {
    name: '移除多余的空行',
    pattern: /\n\s*\n\s*\n/g,
    fix: (content) => {
      return content.replace(/\n\s*\n\s*\n/g, '\n\n');
    }
  }
];

// 检查和优化样式文件
function optimizeStyles() {
  console.log('开始优化样式文件...');
  
  styleFiles.forEach(file => {
    const filePath = path.join(stylesDir, file);
    
    if (!fs.existsSync(filePath)) {
      console.warn(`文件不存在: ${filePath}`);
      return;
    }
    
    try {
      let content = fs.readFileSync(filePath, 'utf8');
      let originalContent = content;
      let changes = 0;
      
      console.log(`\n检查文件: ${file}`);
      
      optimizationRules.forEach(rule => {
        const before = content;
        content = rule.fix(content);
        if (before !== content) {
          changes++;
          console.log(`  - 应用优化规则: ${rule.name}`);
        }
      });
      
      // 如果有更改，写入文件
      if (changes > 0) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`  ✓ 已应用 ${changes} 项优化到 ${file}`);
      } else {
        console.log(`  ✓ ${file} 已经是最优状态`);
      }
      
    } catch (error) {
      console.error(`处理文件 ${file} 时出错:`, error.message);
    }
  });
  
  console.log('\n样式优化完成!');
}

// 运行优化
optimizeStyles();
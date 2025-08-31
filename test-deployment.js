// 云函数部署验证脚本
console.log('🔍 云函数部署验证脚本');
console.log('========================');

// 检查各云函数版本标识
const fs = require('fs');
const path = require('path');

const cloudFunctions = [
  { name: 'createRoom', file: 'cloudfunctions/createRoom/index.js', versionPattern: /版本: v[\d.]+/ },
  { name: 'joinRoom', file: 'cloudfunctions/joinRoom/index.js', versionPattern: /版本: v[\d.]+/ },
  { name: 'debugIOS', file: 'cloudfunctions/debugIOS/index.js', versionPattern: /版本: v[\d.]+/ }
];

console.log('📋 检查云函数版本标识:');
cloudFunctions.forEach(cf => {
  const fullPath = path.join(__dirname, cf.file);
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf8');
    const match = content.match(cf.versionPattern);
    if (match) {
      console.log(`✅ ${cf.name}: ${match[0]}`);
    } else {
      console.log(`❌ ${cf.name}: 未找到版本标识`);
    }
  } else {
    console.log(`❌ ${cf.name}: 文件不存在`);
  }
});

console.log('\n📝 部署后验证步骤:');
console.log('1. 在微信开发者工具中上传并部署所有云函数');
console.log('2. 打开特定房间测试页面 (/pages/debug/specific-room-test)');
console.log('3. 测试房间号: 2YGK33');
console.log('4. 点击"测试特定房间"按钮');
console.log('5. 检查测试结果，确认房间信息正确显示');
console.log('6. iOS设备用户可在"iOS设备扫码问题调试页面"验证参数处理');

console.log('\n📱 iOS设备特别验证:');
console.log('- 使用iOS设备扫描测试小程序码');
console.log('- 确认能正确进入房间页面');
console.log('- 检查控制台日志，确认参数处理流程正确');

console.log('\n💡 常见问题排查:');
console.log('- 如果部署后功能未生效，请检查云函数日志中的版本标识');
console.log('- 确认云函数已正确上传并部署');
console.log('- 检查数据库集合是否已创建');
console.log('- 验证微信Secret配置是否正确');
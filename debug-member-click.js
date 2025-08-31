// 临时调试脚本：分析成员点击逻辑问题
// 这个文件用来模拟和测试不同的成员数据结构

console.log('=== 成员点击逻辑调试分析 ===');

// 模拟不同的成员数据结构
const testCases = [
  {
    name: '云开发数据结构1',
    member: {
      openid: 'user123',
      name: '张三',
      avatarUrl: 'http://example.com/avatar1.jpg',
      balance: 100
    },
    currentOpenid: 'user123'
  },
  {
    name: '云开发数据结构2',
    member: {
      openid: 'user456',
      name: '李四',
      avatarUrl: 'http://example.com/avatar2.jpg',
      balance: -50
    },
    currentOpenid: 'user123'
  },
  {
    name: '传统API数据结构',
    member: {
      id: 'member1',
      nickname: '王五',
      user: {
        wxOpenId: 'user789',
        openId: 'user789'
      },
      avatarUrl: 'http://example.com/avatar3.jpg',
      balance: 0
    },
    currentOpenid: 'user789'
  },
  {
    name: '混合数据结构',
    member: {
      id: 'member2',
      name: '赵六',
      wxOpenId: 'user999',
      avatarUrl: 'http://example.com/avatar4.jpg',
      balance: 200
    },
    currentOpenid: 'user999'
  }
];

// 统一的openid获取函数（与代码中的保持一致）
const getMemberOpenid = (member) => {
  return member.openid || 
         member.user?.wxOpenId || 
         member.user?.openId || 
         member.wxOpenId ||
         member.openId ||
         member.user?.openid ||
         member.id;
};

// 测试每种情况
testCases.forEach((testCase, index) => {
  console.log(`\n--- 测试案例 ${index + 1}: ${testCase.name} ---`);
  console.log('成员数据:', JSON.stringify(testCase.member, null, 2));
  console.log('当前用户openid:', testCase.currentOpenid);
  
  const memberOpenid = getMemberOpenid(testCase.member);
  console.log('提取的成员openid:', memberOpenid);
  
  // 身份验证逻辑
  const memberOpenidStr = String(memberOpenid || '').trim();
  const currentOpenidStr = String(testCase.currentOpenid || '').trim();
  
  const isCurrentUser = memberOpenidStr === currentOpenidStr && 
                       memberOpenidStr !== '' && 
                       currentOpenidStr !== '';
  
  console.log('身份验证结果:', {
    memberOpenidStr,
    currentOpenidStr,
    isCurrentUser,
    shouldShowEditOptions: isCurrentUser,
    shouldShowTransfer: !isCurrentUser
  });
  
  if (isCurrentUser) {
    console.log('✅ 应该显示：编辑选项菜单');
  } else {
    console.log('❌ 应该显示：转账界面');
  }
});

console.log('\n=== 调试分析完成 ===');
console.log('请检查实际的成员数据结构是否与上述测试案例匹配');
console.log('如果不匹配，请提供实际的成员数据结构以便进一步分析');
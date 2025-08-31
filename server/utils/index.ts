// 辅助函数
export function generateRoomId(): string {
  // 生成6位房间码：字母+数字组合，排除易混淆字符
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 排除 I,O,0,1
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generateMemberId(): string {
  return "M" + Math.random().toString(36).substr(2, 8);
}


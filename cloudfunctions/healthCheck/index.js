// 用于检查云函数状态和诊断问题的简单脚本
// 可以直接复制到云函数控制台执行

/**
 * 云函数健康检查函数
 * 用于检查云函数状态和配置
 */

// 云函数入口
exports.main = async (event, context) => {
  console.log('🔍 云函数健康检查工具 v1.0');
  console.log('接收参数:', event);
  
  // 默认响应
  const response = {
    success: true,
    version: 'v1.0',
    timestamp: new Date().toISOString(),
    runtime: process.version,
    environment: process.env.NODE_ENV || 'unknown',
    cloudEnv: process.env.TCB_ENV || 'unknown',
  };
  
  // 处理ping请求（用于简单连通性测试）
  if (event.action === 'ping') {
    return {
      ...response,
      message: 'pong',
      event
    };
  }
  
  // 处理版本查询
  if (event.action === 'version') {
    return {
      ...response,
      message: '云函数正常运行'
    };
  }
  
  // 处理诊断请求
  if (event.action === 'diagnose') {
    // 这里添加更多诊断逻辑
    const diagnoseResult = {
      nodeVersion: process.version,
      memoryUsage: process.memoryUsage(),
      environment: process.env,
      // 添加更多诊断信息
    };
    
    return {
      ...response,
      message: '诊断完成',
      diagnose: diagnoseResult
    };
  }
  
  // 默认情况，提供健康状态
  return {
    ...response,
    message: '云函数健康检查器已准备好接受命令',
    availableCommands: ['ping', 'version', 'diagnose']
  };
};
// 添加 Wiki 菜单配置
module.exports = {
  // 基本配置
  wikiConfig: {
    enabled: true,
    rootDir: 'wiki',
    defaultPage: 'Home.md',
    
    // 菜单配置
    menu: [
      {
        title: '文档首页',
        path: '/Home.md'
      },
      {
        title: '用户文档',
        children: [
          { title: '用户指南', path: '/用户指南.md' },
          { title: '常见问题', path: '/常见问题.md' }
        ]
      },
      {
        title: '开发文档',
        children: [
          { title: '开发文档', path: '/开发文档.md' },
          { title: '贡献指南', path: '/贡献指南.md' },
          { title: 'iOS扫码问题解决方案', path: '/iOS扫码问题解决方案.md' }
        ]
      },
      {
        title: 'Wiki 使用',
        children: [
          { title: '如何使用Wiki', path: '/如何使用Wiki.md' },
          { title: 'Wiki配置说明', path: '/Wiki配置说明.md' }
        ]
      }
    ],
    
    // 搜索配置
    search: {
      enabled: true,
      placeholder: '搜索文档...'
    },
    
    // 编辑配置
    edit: {
      enabled: true,
      editLinkText: '编辑此页'
    }
  }
};
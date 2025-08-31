# Wiki 配置说明

本文档说明了如何配置和使用项目的 Wiki 功能。

## Wiki 文件结构

```
keep-accounts/
└── wiki/                    # Wiki 根目录
    ├── Home.md              # Wiki 首页
    ├── 用户指南.md            # 用户使用指南
    ├── 开发文档.md            # 开发者文档
    ├── 常见问题.md            # 常见问题解答
    ├── 贡献指南.md            # 项目贡献指南
    ├── 如何使用Wiki.md        # Wiki 使用说明
    └── iOS扫码问题解决方案.md   # 技术解决方案文档
```

## 如何启用 Wiki

### 在 Qoder IDE 中启用 Wiki

1. 首先确认 Wiki 目录已存在（/Users/liuliping/Documents/打牌记账/keep-accounts/wiki/）
2. 打开 Qoder IDE
3. 点击左侧导航栏中的 "仓库 WIKI" 选项
4. 系统将自动识别并加载 wiki 目录下的内容

如果 "仓库 WIKI" 选项不可见或无法正常工作：

1. 确保你有最新版本的 Qoder IDE
2. 检查 IDE 的设置中是否启用了 Wiki 功能
3. 如果问题仍然存在，可以尝试重启 IDE

### 在 GitHub 上启用 Wiki

如果你的项目托管在 GitHub 上，可以按照以下步骤配置 GitHub Wiki：

1. 在 GitHub 仓库页面，点击 "Settings"
2. 在设置页面中，确保 "Wiki" 功能已启用
3. 返回仓库页面，点击顶部导航栏中的 "Wiki" 选项卡
4. 点击 "Create the first page" 创建 Wiki 首页
5. 可以将现有的 Wiki 内容导入到 GitHub Wiki 中

将本地 Wiki 推送到 GitHub（如果已启用 GitHub Wiki）：

```bash
# 克隆 Wiki 仓库
git clone https://github.com/USERNAME/REPOSITORY.wiki.git

# 复制本地 Wiki 文件到克隆的仓库
cp -r /Users/liuliping/Documents/打牌记账/keep-accounts/wiki/* ./REPOSITORY.wiki/

# 提交并推送更改
cd REPOSITORY.wiki
git add .
git commit -m "Add Wiki content"
git push origin master
```

## Wiki 使用规范

### 页面命名

- 使用有意义的文件名
- 中文页面使用中文文件名
- 技术文档可以使用英文文件名
- 文件扩展名使用 `.md`

### 内容组织

- 使用 Markdown 格式编写内容
- 每个页面都应有一个一级标题（# 标题）
- 使用二级标题（##）和三级标题（###）组织内容
- 使用列表、表格、代码块等格式化内容
- 在适当的地方添加链接，连接到其他 Wiki 页面

### 维护责任

- 项目所有成员都有责任维护 Wiki 内容
- 添加新功能时，应同步更新相关文档
- 定期检查 Wiki 内容是否过时，并进行更新
- 对于重大变更，应在提交前征求团队其他成员的意见
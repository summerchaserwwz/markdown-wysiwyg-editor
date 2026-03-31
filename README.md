# Markdown WYSIWYG Editor

一个面向 VS Code / Antigravity 的 Markdown 自定义编辑器，目标是把“打开 `.md` 先看源码、想看效果还要手动开预览”的工作流，升级成更接近 Obsidian Live Preview 的连续所见即所得编辑体验。

当前版本聚焦三件事：

- 连续渲染编辑：打开 Markdown 直接进入渲染结果，点击内容即可原位编辑。
- 双视图切换：右上角一键在 `Raw Markdown` 与 `连续渲染` 之间切换。
- Obsidian 风格体验：暗色 Nord / One Dark 混合主题、紧凑右侧大纲、本地图片与 `![[image.png]]` 嵌入支持。

## 1. 项目定位

这个项目不是传统的“双栏 Markdown 预览器”，而是一个基于 VS Code Custom Editor 的连续渲染编辑器原型。它要解决的问题是：

- 打开 `.md` 文件后不想先看源码
- 编辑时不想在源码与预览之间来回切换
- 想保留 Markdown 原文文件作为最终存储格式
- 想在 VS Code / Antigravity 中获得更接近 Obsidian 的阅读和编辑体验

## 2. 当前能力

### 2.1 编辑体验

- 默认接管 `*.md` 文件打开方式
- 连续 Live Preview 原位编辑
- 点击块内容进入编辑态
- 离开当前块后自动保存
- `Ctrl+S` / `Cmd+S` 立即保存
- `Esc` 撤销当前块未保存修改
- 右上角一键切换 `Raw` / `渲染版`
- 右侧紧凑型大纲侧栏
- 大纲支持点击跳转与折叠收起

### 2.2 已支持语法

块级结构：

- 标题
- 段落
- 无序列表
- 有序列表
- 任务列表
- 引用
- 代码块
- 表格
- 分割线

行内结构：

- 粗体
- 斜体
- 删除线
- 行内代码
- 高亮 `==mark==`
- 显式链接
- 裸链接自动识别
- 邮箱自动链接
- 标准 Markdown 图片 `![alt](path)`
- Obsidian 图片嵌入 `![[image.png]]`

### 2.3 图片解析策略

当前版本会按以下顺序解析本地图片：

1. 当前 Markdown 文件所在目录
2. 当前工作区根目录
3. Obsidian 风格 basename 搜索

因此大部分本地知识库截图、Pasted image、相对路径图片都能直接显示。

## 3. 快速开始

### 3.1 环境要求

- Windows 10
- Node.js 20+ 或 22+
- Git
- VS Code 1.100+ 或兼容发行版
- Antigravity（可选）

### 3.2 拉取源码

```bat
git clone https://github.com/summerchaserwwz/markdown-wysiwyg-editor.git
cd /d markdown-wysiwyg-editor
```

### 3.3 运行测试、构建和打包

```bat
cd /d extension
npm.cmd test
npm.cmd run build
npm.cmd run package
```

打包后的 VSIX 会输出到：

`output\`

## 4. 安装

### 4.1 安装到 Antigravity

```bat
output\install-antigravity.cmd
```

安装完成后：

1. 在 Antigravity 中执行 `Developer: Reload Window`
2. 打开任意 `.md` 文件
3. 如未自动接管，执行 `Reopen With...`
4. 选择 `Markdown WYSIWYG Editor`

### 4.2 安装到标准 VS Code

```bat
output\install-vscode.cmd
```

更详细的安装步骤见 [docs/INSTALL.md](docs/INSTALL.md)。

## 5. 基本使用

### 5.1 连续渲染编辑

- 单击标题、段落、列表、引用、代码块，即可直接编辑
- 离开当前块后自动回写 Markdown
- `Ctrl+S` 立即保存当前块
- `Esc` 放弃当前块尚未保存的修改

### 5.2 Raw / 渲染切换

- 右上角 `切到 Raw`：进入整篇 Markdown 源码视图
- 右上角 `切到渲染`：回到连续预览编辑模式
- Raw 模式下支持整篇保存与撤销

### 5.3 右侧大纲

- 自动提取所有 Markdown 标题
- 多级缩进显示
- 点击跳转
- 支持折叠收起
- 收起后保留窄栏按钮，便于快速恢复

完整使用说明见 [docs/USAGE.md](docs/USAGE.md)。

## 6. 项目结构

```text
.
├─ docs/
│  ├─ INSTALL.md
│  ├─ USAGE.md
│  ├─ PUBLISH.md
│  ├─ RELEASE.md
│  ├─ plans/
│  └─ releases/
├─ extension/
│  ├─ package.json
│  ├─ scripts/
│  └─ src/
├─ output/
│  ├─ install-antigravity.cmd
│  ├─ install-vscode.cmd
│  └─ *.vsix
├─ tools/
│  ├─ publish-github.cmd
│  └─ create-release.cmd
├─ CHANGELOG.md
├─ CONTRIBUTING.md
├─ LICENSE
└─ README.md
```

核心文件：

- 扩展入口：[`extension/src/extension.js`](extension/src/extension.js)
- 编辑器宿主：[`extension/src/editor/markdown-editor-provider.cjs`](extension/src/editor/markdown-editor-provider.cjs)
- 文档模型：[`extension/src/editor/document-model.cjs`](extension/src/editor/document-model.cjs)
- 资源解析：[`extension/src/editor/resource-resolver.cjs`](extension/src/editor/resource-resolver.cjs)
- Markdown 渲染：[`extension/src/shared/markdown-blocks.cjs`](extension/src/shared/markdown-blocks.cjs)
- Webview 交互：[`extension/src/webview/main.js`](extension/src/webview/main.js)
- 主样式：[`extension/src/webview/styles.css`](extension/src/webview/styles.css)
- 主题变量：[`extension/src/webview/themes/nord-one-dark.css`](extension/src/webview/themes/nord-one-dark.css)

## 7. 开发命令

在 `extension\` 目录下执行：

```bat
npm.cmd test
npm.cmd run build
npm.cmd run package
```

- `npm.cmd test`：运行 Node 原生测试
- `npm.cmd run build`：做语法检查
- `npm.cmd run package`：打包 VSIX

## 8. 开源发布

### 8.1 推送到 GitHub

```bat
tools\publish-github.cmd
```

### 8.2 创建 GitHub Release

```bat
tools\create-release.cmd
```

详细说明：

- [docs/PUBLISH.md](docs/PUBLISH.md)
- [docs/RELEASE.md](docs/RELEASE.md)

## 9. 当前版本

当前仓库版本：`0.1.1`

本次版本重点变化：

- 新增右上角 Raw / 渲染切换
- 右侧大纲改为更紧凑的 Obsidian 风格
- 全局字体整体下调一号
- 重写 GitHub 仓库首页与发布文档

详细版本记录见 [CHANGELOG.md](CHANGELOG.md)。

## 10. 已知限制

当前版本仍是一个“可用原型”，不是完整的 CommonMark / Obsidian 编辑器实现。已知限制包括：

- 仍然是按块编辑，不是无限连续文流编辑器
- 复杂嵌套列表与复杂表格支持有限
- 脚注、数学公式、Mermaid 尚未完整支持
- Obsidian 完整 wikilink 生态尚未全部接入
- 目前通过 VSIX 分发，尚未发布到 VS Code Marketplace

## 11. 借鉴与参考

- Obsidian Nord 配色参考：
  [insanum/obsidian_nord](https://github.com/insanum/obsidian_nord)
- Markdown 渲染增强方向：
  [markdown-it](https://github.com/markdown-it/markdown-it)
  [remark-gfm](https://github.com/remarkjs/remark-gfm)

## 12. 贡献

欢迎提 Issue、提 PR、给出使用反馈。

贡献说明见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 13. License

MIT

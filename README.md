# Markdown WYSIWYG Editor

一个面向 VS Code / Antigravity 的 Markdown 自定义编辑器，目标是把“打开 Markdown 只能看源码”升级成更接近 Obsidian Live Preview 的连续所见即所得编辑体验。

当前版本重点解决这些问题：

- 打开 `.md` 文件后直接进入连续 Live Preview，而不是先看到原始源码。
- 可以直接在渲染结果里改内容，离开当前块后自动回写 Markdown。
- 视觉风格使用暗色底 + 柔和彩虹强调，适合长文阅读。
- 支持表格、分割线、高亮、裸链接、邮箱链接、Obsidian 风格图片嵌入。
- 提供可直接安装到 Antigravity 和标准 VS Code 的分发脚本。

## 1. 项目定位

这个项目不是“把 Markdown 变成一个静态预览页”，而是一个基于 VS Code Custom Editor 的连续编辑器原型。它重点优化的是以下编辑体验：

- 连续阅读：文档看起来更像成品页面，而不是一行一行源码。
- 原位修改：点击标题、段落、列表、引用、代码块后可以直接在当前位置编辑。
- 低切换成本：不用在“源码模式 / 预览模式”之间来回切。
- 本地使用友好：支持 VSIX 安装，适合本地知识库、研究记录、长文草稿和 Obsidian 仓库内容。

## 2. 当前功能

### 2.1 编辑体验

- 默认接管 `*.md` 文件打开方式
- 连续 Live Preview 原位编辑
- 点击块内容后直接进入编辑态
- 离开当前块后自动保存
- `Ctrl+S` / `Cmd+S` 立即保存当前块
- `Esc` 撤销当前块尚未提交的修改
- 文档右侧可折叠大纲
- 大纲支持点击跳转

### 2.2 已支持的 Markdown / Obsidian 语法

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

### 2.3 图片支持说明

当前版本优先支持下面几类图片引用：

- 远程图片：`https://...`
- 标准 Markdown 本地相对路径图片
- `file:///...` 形式的本地文件
- Obsidian 常见的 `![[Pasted image xxx.png]]`

图片解析策略是：

1. 先尝试按当前文档所在目录解析
2. 再尝试按当前工作区根目录解析
3. 如果是 Obsidian 风格 basename 嵌入，再在工作区里搜索同名文件

## 3. 快速开始

### 3.1 环境要求

- Windows 10
- Node.js 20+ 或 22+
- VS Code 1.100+ 或兼容版本
- Antigravity（可选）

当前扩展没有依赖第三方 npm 包，构建和测试主要依赖 Node 自带能力与系统自带 `tar`。

### 3.2 拉取源码

```bat
git clone https://github.com/summerchaserwwz/markdown-wysiwyg-editor.git
cd /d markdown-wysiwyg-editor
```

### 3.3 运行测试与打包

```bat
cd /d extension
npm.cmd test
npm.cmd run build
npm.cmd run package
```

打包完成后，VSIX 会输出到：

`output\`

更详细的安装步骤见：[docs/INSTALL.md](docs/INSTALL.md)

## 4. 怎么用

完整使用说明见：[docs/USAGE.md](docs/USAGE.md)

这里给一个最短路径：

1. 先安装扩展
2. 在 VS Code 或 Antigravity 里执行 `Developer: Reload Window`
3. 打开任意 `.md` 文件
4. 如果没有自动接管，执行 `Reopen With...`
5. 选择 `Markdown WYSIWYG Editor`

常用操作：

- 单击内容：进入当前块编辑态
- 点击别处：自动保存当前块
- `Ctrl+S`：立即保存
- `Esc`：撤销当前块未保存修改
- 右侧大纲按钮：展开/收起大纲
- 点击大纲项：跳转到对应标题

## 5. 目录结构

```text
.
├─ docs/
│  ├─ INSTALL.md
│  ├─ USAGE.md
│  └─ plans/
├─ extension/
│  ├─ package.json
│  ├─ scripts/
│  └─ src/
├─ output/
│  ├─ install-antigravity.cmd
│  └─ install-vscode.cmd
├─ CHANGELOG.md
├─ CONTRIBUTING.md
├─ LICENSE
└─ README.md
```

核心源码位置：

- 扩展入口：[`extension/src/extension.js`](extension/src/extension.js)
- 编辑器宿主：[`extension/src/editor/markdown-editor-provider.cjs`](extension/src/editor/markdown-editor-provider.cjs)
- 资源解析：[`extension/src/editor/resource-resolver.cjs`](extension/src/editor/resource-resolver.cjs)
- 文档模型：[`extension/src/editor/document-model.cjs`](extension/src/editor/document-model.cjs)
- Markdown 渲染：[`extension/src/shared/markdown-blocks.cjs`](extension/src/shared/markdown-blocks.cjs)
- Webview 交互：[`extension/src/webview/main.js`](extension/src/webview/main.js)
- 主题样式：[`extension/src/webview/styles.css`](extension/src/webview/styles.css)

## 6. 开发命令

在 `extension` 目录下执行：

```bat
npm.cmd test
npm.cmd run build
npm.cmd run package
```

含义分别是：

- `npm.cmd test`：运行 Node 原生测试
- `npm.cmd run build`：做语法检查
- `npm.cmd run package`：生成 VSIX

## 7. 发布到 GitHub

如果你准备把当前项目发布成公开仓库，可以参考：

- 发布说明：[docs/PUBLISH.md](docs/PUBLISH.md)
- 自动发布脚本：[`tools/publish-github.cmd`](tools/publish-github.cmd)

## 8. 已知限制

当前版本是一个可用原型，不是完整 CommonMark / Obsidian 编辑器实现。下面这些点需要提前知道：

- 仍然是“按块编辑”，不是完全无边界的文流编辑器
- 对复杂嵌套列表、复杂表格、脚注、Mermaid、数学公式还没有完整支持
- Obsidian 的完整 wikilink 生态还没全部接入
- 图片搜索目前只覆盖“当前目录 + 工作区 basename 搜索”的常见场景
- 没有发布到 VS Code Marketplace，目前主要通过 VSIX 安装

## 9. 适用场景

- 个人知识库笔记
- 研究报告 / 技术文档草稿
- Obsidian 仓库里的 Markdown 内容浏览与轻编辑
- 想在 VS Code / Antigravity 里获得更接近 Obsidian Live Preview 的体验

## 10. 参考与借鉴

- Obsidian Nord 配色参考：
  [insanum/obsidian_nord](https://github.com/insanum/obsidian_nord)
- Markdown 渲染增强方向：
  [markdown-it](https://github.com/markdown-it/markdown-it)
  [remark-gfm](https://github.com/remarkjs/remark-gfm)

当前版本没有直接引入这些依赖，原因是本项目优先保持“无额外 npm 依赖、可在受限环境直接构建”的形态。

## 11. 版本记录与贡献

- 版本记录：[CHANGELOG.md](CHANGELOG.md)
- 贡献方式：[CONTRIBUTING.md](CONTRIBUTING.md)
- 授权协议：[LICENSE](LICENSE)

## 12. License

MIT

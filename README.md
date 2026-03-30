# Markdown WYSIWYG Editor Distribution Project

这个目录是新的完整分发项目，基于现有连续 Live Preview 版本继续整理，目标是让 Markdown 在 VS Code / Antigravity 中获得更接近 Obsidian Live Preview 的体验，并直接提供可安装包、安装脚本和安装文档。

## 项目目标

- 打开 `.md` 文件即进入连续 Live Preview
- 直接在渲染结果中原位编辑并回写 Markdown
- 用更接近 Obsidian Nord 的暗色底，再加入 VS Code One Dark 风格的彩色强调
- 提升表格、分割线、高亮、自动链接等渲染效果
- 输出可直接安装到 Antigravity 和标准 VS Code 的 `.vsix`

## 当前能力

- 默认接管 `*.md` 文件打开方式
- 连续 Live Preview 原位编辑
- 离开当前块时自动保存
- `Ctrl+S` 手动触发立即保存
- `Esc` 撤销当前块尚未提交的修改
- 支持的块级结构：
  - 标题
  - 段落
  - 无序列表 / 有序列表 / 任务列表
  - 引用
  - 代码块
  - 表格
  - 分割线
- 支持的常见行内语法：
  - 粗体
  - 斜体
  - 删除线
  - 行内代码
  - 高亮 `==mark==`
  - 显式链接
  - 裸链接自动识别
  - 邮箱自动链接
  - 图片

## 目录结构

- 插件源码：[extension](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/extension)
- 打包输出：[output](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/output)
- 安装文档：[INSTALL.md](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/docs/INSTALL.md)
- 实施计划：[2026-03-30-markdown-live-preview-nord-distribution.md](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/docs/plans/2026-03-30-markdown-live-preview-nord-distribution.md)

## 关键源码

- 扩展入口：[extension.js](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/extension.js)
- 自定义编辑器宿主：[markdown-editor-provider.cjs](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/editor/markdown-editor-provider.cjs)
- 文档模型：[document-model.cjs](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/editor/document-model.cjs)
- Markdown 渲染器：[markdown-blocks.cjs](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/shared/markdown-blocks.cjs)
- Webview 交互：[main.js](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/webview/main.js)
- Nord + One Dark 主题：[nord-one-dark.css](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/webview/themes/nord-one-dark.css)

## 打包

在扩展目录下运行：

```bat
cd /d E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution\extension
npm.cmd test
npm.cmd run build
npm.cmd run package
```

打包完成后，安装包会出现在：

[output](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/output)

## 安装

详细步骤见：

[INSTALL.md](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/docs/INSTALL.md)

如果只想一键安装：

- Antigravity: [install-antigravity.cmd](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/output/install-antigravity.cmd)
- VS Code: [install-vscode.cmd](/E:/codex_playground/sessions/2026-03-30-markdown-live-preview-nord-distribution/output/install-vscode.cmd)

## 参考与借鉴

- Obsidian Nord 主题配色参考：
  [insanum/obsidian_nord](https://github.com/insanum/obsidian_nord)
- Markdown 渲染增强参考方向：
  [markdown-it](https://github.com/markdown-it/markdown-it)
  [remark-gfm](https://github.com/remarkjs/remark-gfm)

当前项目没有直接引入这些依赖包，因为这台环境访问 `registry.npmjs.org` 不稳定；所以这里采用的是本地实现、按需求补齐 GFM 常见能力的方案。

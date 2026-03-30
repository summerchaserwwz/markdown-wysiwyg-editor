# Contributing

欢迎提交 Issue、改进建议和 Pull Request。

## 1. 开发环境

- Windows 10
- Node.js 20+
- Git
- VS Code 或 Antigravity

## 2. 项目结构

- `extension/`：扩展源码
- `extension/src/editor/`：自定义编辑器宿主与文档同步逻辑
- `extension/src/shared/`：Markdown 解析与 HTML 渲染
- `extension/src/webview/`：Webview 交互与样式
- `docs/`：安装、使用和补充文档
- `output/`：安装脚本

## 3. 本地开发命令

在 `extension/` 目录执行：

```bat
npm.cmd test
npm.cmd run build
npm.cmd run package
```

## 4. 提交规范

推荐使用 Conventional Commits 风格：

- `feat:` 新功能
- `fix:` Bug 修复
- `docs:` 文档更新
- `style:` 样式或视觉调整
- `refactor:` 重构
- `test:` 测试补充
- `chore:` 杂项维护

示例：

```text
feat: add collapsible outline sidebar
fix: resolve obsidian image embeds in workspace
docs: expand installation and usage guides
```

## 5. PR 建议

提交 PR 前请至少确认：

1. `npm.cmd test` 通过
2. `npm.cmd run build` 通过
3. 如改动打包逻辑，`npm.cmd run package` 通过
4. 文档已同步更新

## 6. Issue 建议模板

建议 Issue 至少包含：

- 问题描述
- 最小 Markdown 复现样例
- 预期行为
- 实际行为
- 系统环境

## 7. 当前最欢迎的贡献方向

- 更完整的 Markdown / Obsidian 语法支持
- 更平滑的连续编辑体验
- 更完整的图片、附件和 wikilink 解析
- 更完善的测试覆盖
- 更丰富的主题与可配置项

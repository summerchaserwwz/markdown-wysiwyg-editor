# Contributing

欢迎提交 Issue、设计建议、Bug 修复和 Pull Request。

## 1. 开发环境

- Windows 10
- Node.js 20+ 或 22+
- Git
- VS Code 或 Antigravity

## 2. 项目结构

- `extension/`：扩展源码
- `extension/src/editor/`：自定义编辑器宿主、文档模型、资源解析
- `extension/src/shared/`：Markdown 解析与 HTML 渲染
- `extension/src/webview/`：Webview 交互、主题与样式
- `extension/src/test/`：Node 原生测试
- `output/`：安装脚本与打包产物
- `tools/`：GitHub 推送与 release 脚本
- `docs/`：安装、使用、发布、release 文档

## 3. 本地开发命令

```bat
cd /d extension
npm.cmd test
npm.cmd run build
npm.cmd run package
```

要求：

1. `npm.cmd test` 通过
2. `npm.cmd run build` 通过
3. 如涉及打包、安装或版本逻辑，`npm.cmd run package` 通过

## 4. 提交规范

推荐使用 Conventional Commits：

- `feat:` 新功能
- `fix:` Bug 修复
- `docs:` 文档更新
- `style:` 样式调整
- `refactor:` 重构
- `test:` 测试补充
- `chore:` 维护项

示例：

```text
feat: add raw markdown toggle view
style: tighten outline sidebar spacing
docs: rewrite release and publish guides
fix: resolve obsidian image embeds from workspace root
```

## 5. Pull Request 建议

PR 描述建议包含：

- 背景和目标
- 改动范围
- 用户可见变化
- 验证方式
- 是否涉及文档、版本号、release 包

## 6. Issue 建议模板

建议至少提供：

- 最小 Markdown 复现样例
- 实际行为
- 期望行为
- 使用环境：Windows 版本、VS Code / Antigravity 版本、Node 版本
- 是否涉及本地图片、Obsidian 语法、工作区路径

## 7. 当前欢迎贡献的方向

- 更完整的 Markdown / GFM 支持
- 更完整的 Obsidian wikilink / embed 支持
- 更强的表格编辑体验
- 更完善的图片、附件与资源解析
- 更完整的 GitHub Actions / 自动发布链路

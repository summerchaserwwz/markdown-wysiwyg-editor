# VS Code Markdown 所见即所得插件 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 构建一个 VS Code 扩展，使 `.md` 文件默认以单栏所见即所得编辑器打开，并可直接在渲染结果上编辑后写回 Markdown。

**Architecture:** 扩展使用 `CustomTextEditorProvider` 接管 `*.md` 文件打开方式，在 Webview 中嵌入基于 Markdown 的富文本编辑器。扩展宿主负责文档读取、变更同步、保存和命令注册，Webview 负责渲染、编辑和向宿主回传 Markdown 文本。

**Tech Stack:** TypeScript、VS Code Extension API、Vite、Milkdown、Vitest

---

### Task 1: 初始化扩展工程骨架

**Files:**
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/package.json`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/tsconfig.json`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/vitest.config.ts`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/extension.ts`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/editor/markdownEditorProvider.ts`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/main.ts`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/index.html`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/styles.css`

**Step 1: 写配置测试**

Run:
```bash
npm test
```

Expected: 测试失败，提示 `package.json` 中尚未声明 Markdown 自定义编辑器。

**Step 2: 补充最小工程配置**

Run:
```bash
npm install
```

Expected: 工程依赖安装完成，仍有测试待补齐。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/docs/plans/2026-03-25-vscode-md-wysiwyg-plugin.md
git commit -m "docs: add vscode markdown wysiwyg extension plan"
```

Expected: 计划文档单独入库。

### Task 2: 以测试定义扩展配置与 HTML 生成逻辑

**Files:**
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/editor/webviewHtml.ts`
- Test: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/test/packageJson.test.ts`
- Test: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/test/webviewHtml.test.ts`

**Step 1: 编写失败测试**

Run:
```bash
npm test
```

Expected: 断言失败，暴露出自定义编辑器配置和 Webview HTML 结构缺失。

**Step 2: 实现最小代码让测试转绿**

Run:
```bash
npm test
```

Expected: 单元测试通过。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension
git commit -m "test: define markdown custom editor contract"
```

Expected: 配置契约和 HTML 生成逻辑有独立提交。

### Task 3: 实现 VS Code 自定义 Markdown 编辑器

**Files:**
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/extension.ts`
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/editor/markdownEditorProvider.ts`
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/editor/webviewHtml.ts`

**Step 1: 写失败测试覆盖消息协议和更新逻辑**

Run:
```bash
npm test
```

Expected: 变更同步相关测试失败。

**Step 2: 实现宿主侧消息通信**

Run:
```bash
npm test
```

Expected: 消息协议与文档更新逻辑通过。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension
git commit -m "feat: add markdown custom editor provider"
```

Expected: 宿主侧能力入库。

### Task 4: 实现 Webview 所见即所得编辑体验

**Files:**
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/main.ts`
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/index.html`
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/styles.css`

**Step 1: 写失败测试覆盖编辑器初始化参数**

Run:
```bash
npm test
```

Expected: Webview 编辑器桥接逻辑测试失败。

**Step 2: 实现 Milkdown 编辑器和宿主同步**

Run:
```bash
npm test
npm run build
```

Expected: 单元测试通过，扩展构建成功。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension
git commit -m "feat: add markdown wysiwyg webview editor"
```

Expected: Webview 体验入库。

### Task 5: 验证与文档

**Files:**
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/README.md`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/.vscodeignore`

**Step 1: 运行验证命令**

Run:
```bash
npm test
npm run build
npm run package
git status --short
```

Expected: 测试与打包通过，只剩预期变更。

**Step 2: 编写使用说明**

Run:
```bash
type README.md
```

Expected: 包含安装、调试、默认打开 `.md` 的说明。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin
git commit -m "docs: add usage guide for markdown wysiwyg extension"
```

Expected: 交付材料完整。

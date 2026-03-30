# Markdown Live Preview Nord Distribution Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 基于现有 Markdown Live Preview 插件，整理出一个新的可分发项目目录，增强 Markdown 渲染能力，重做为更接近 Obsidian Nord 与 VS Code One Dark 混合风格的暗色主题，并产出安装包、安装脚本、安装文档，同时直接安装到 Antigravity。

**Architecture:** 新项目以当前连续 Live Preview 版本为基线，在独立会话目录内继续演进。核心思路仍然是 `CustomTextEditorProvider + Webview`，其中宿主负责文档同步，Webview 负责连续编辑体验，Markdown 解析层负责补齐表格、分割线、强调、引用、任务列表等常见 GFM 能力。分发层继续沿用本地 `VSIX` 打包脚本，并新增 Antigravity 安装脚本与完整交付目录。

**Tech Stack:** Node.js、VS Code Extension API、原生 CommonJS、Node test runner、Windows bat/cmd 脚本

---

### Task 1: 建立新项目目录并固化计划

**Files:**
- Create: `sessions/2026-03-30-markdown-live-preview-nord-distribution/docs/plans/2026-03-30-markdown-live-preview-nord-distribution.md`
- Copy: `sessions/2026-03-30-markdown-live-preview-nord-distribution/**`

**Step 1: 检查当前基线**

Run:
```bash
git status --short
git log --oneline -8 -- sessions/2026-03-25-vscode-md-wysiwyg-plugin
```

Expected: 确认旧项目已有连续 Live Preview 和 `.vsix` 打包能力，并识别你后续手改的样式差异。

**Step 2: 创建新目录并复制基线**

Run:
```bash
mkdir sessions\2026-03-30-markdown-live-preview-nord-distribution
xcopy sessions\2026-03-25-vscode-md-wysiwyg-plugin\* sessions\2026-03-30-markdown-live-preview-nord-distribution\ /E /I /Y
```

Expected: 新目录完整具备 docs、extension、output 三层结构。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-30-markdown-live-preview-nord-distribution/docs/plans/2026-03-30-markdown-live-preview-nord-distribution.md
git commit -m "docs: add nord distribution implementation plan"
```

Expected: 计划文档单独可追溯。

### Task 2: 用失败测试定义 Markdown 渲染增强

**Files:**
- Modify: `sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/test/markdown-blocks.test.cjs`
- Modify: `sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/shared/markdown-blocks.cjs`

**Step 1: 写失败测试**

Run:
```bash
npm.cmd test
```

Expected: 针对表格、分割线、高亮、自动链接或 GFM 细节的新增测试先失败。

**Step 2: 写最小实现**

Run:
```bash
npm.cmd test
```

Expected: Markdown 解析与 HTML 渲染测试转绿。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/test/markdown-blocks.test.cjs sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/shared/markdown-blocks.cjs
git commit -m "feat: enhance markdown rendering coverage"
```

Expected: 渲染能力增强有独立提交。

### Task 3: 重做 Nord + One Dark 混合主题与连续 Live Preview 视觉

**Files:**
- Create: `sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/webview/themes/nord-one-dark.css`
- Modify: `sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/webview/styles.css`
- Modify: `sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/webview/main.js`

**Step 1: 写失败测试**

Run:
```bash
npm.cmd test
```

Expected: 新增主题接线或连续编辑交互相关测试失败。

**Step 2: 实现样式与交互调整**

Run:
```bash
npm.cmd test
npm.cmd run build
```

Expected: 连续编辑交互与主题样式逻辑可通过当前测试与语法检查。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/src/webview
git commit -m "feat: add nord one-dark live preview theme"
```

Expected: 主题与前端交互改动独立入库。

### Task 4: 产出完整分发目录、安装脚本和文档

**Files:**
- Modify: `sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/package.json`
- Modify: `sessions/2026-03-30-markdown-live-preview-nord-distribution/README.md`
- Create: `sessions/2026-03-30-markdown-live-preview-nord-distribution/output/install-antigravity.cmd`
- Create: `sessions/2026-03-30-markdown-live-preview-nord-distribution/output/install-vscode.cmd`
- Create: `sessions/2026-03-30-markdown-live-preview-nord-distribution/docs/INSTALL.md`
- Modify: `sessions/2026-03-30-markdown-live-preview-nord-distribution/extension/scripts/package-vsix.cjs`

**Step 1: 写失败测试**

Run:
```bash
npm.cmd test
```

Expected: 打包元数据或分发路径校验先失败。

**Step 2: 实现打包与安装材料**

Run:
```bash
npm.cmd test
npm.cmd run package
```

Expected: 新版本 `.vsix` 在 `output/` 中生成，安装脚本与说明文档齐全。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-30-markdown-live-preview-nord-distribution
git commit -m "build: prepare distributable markdown live preview package"
```

Expected: 分发材料、脚本和文档入库。

### Task 5: 安装到 Antigravity 并完成最终验证

**Files:**
- Output: `sessions/2026-03-30-markdown-live-preview-nord-distribution/output/*.vsix`
- Output: `C:\Users\wwz\.antigravity\extensions\codex-local.vscode-markdown-wysiwyg-editor-*`

**Step 1: 运行最终验证**

Run:
```bash
npm.cmd test
npm.cmd run build
npm.cmd run package
git status --short
```

Expected: 测试、语法检查、打包都通过，只剩预期变更。

**Step 2: 安装到 Antigravity**

Run:
```bash
C:\Users\wwz\AppData\Local\Programs\Antigravity\bin\antigravity.cmd --install-extension E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution\output\<vsix-file> --force
```

Expected: Antigravity 成功更新或安装此扩展。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-30-markdown-live-preview-nord-distribution
git commit -m "docs: add installation and distribution guidance"
```

Expected: 新项目、安装包、安装文档和安装脚本都可回溯。

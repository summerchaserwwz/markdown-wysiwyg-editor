# VS Code Markdown Continuous Live Preview Upgrade Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将当前 Markdown 自定义编辑器升级为更接近 Obsidian 的连续 Live Preview，并生成可直接安装的 `.vsix` 包。

**Architecture:** Webview 继续采用自研 Markdown 分块模型，但交互从“点击块进入独立编辑器”升级为“整页连续预览中原位编辑并自动回写”。打包层不依赖 `vsce`，改为根据真实 `.vsixmanifest` 结构自行生成 manifest 与 VSIX ZIP 包，并用本机 `code.cmd` / `antigravity.cmd` 做安装验证。

**Tech Stack:** Node.js、VS Code Extension API、原生 Webview、bsdtar、Node test runner

---

### Task 1: 先用测试定义连续 Live Preview 的文档编辑模型

**Files:**
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/test/document-model.test.cjs`
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/editor/document-model.cjs`

**Step 1: 写失败测试**

Run:
```bash
npm.cmd test
```

Expected: 新的连续编辑行为测试失败，说明当前模型还只能做块替换，不能支持整页原位连续编辑状态。

**Step 2: 实现最小模型**

Run:
```bash
npm.cmd test
```

Expected: 文档模型相关测试重新通过。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/test/document-model.test.cjs
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/editor/document-model.cjs
git commit -m "test: define continuous live preview model"
```

Expected: 连续编辑模型有独立提交。

### Task 2: 实现连续 Live Preview Webview

**Files:**
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/main.js`
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/styles.css`
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/editor/markdown-editor-provider.cjs`

**Step 1: 写失败测试或协议断言**

Run:
```bash
npm.cmd test
npm.cmd run build
```

Expected: 如有协议不兼容或脚本语法问题，在这一轮暴露。

**Step 2: 实现连续原位编辑**

Run:
```bash
npm.cmd test
npm.cmd run build
```

Expected: 测试和语法检查通过，Webview 支持自动保存、失焦同步、无按钮的连续编辑交互。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/main.js
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/webview/styles.css
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/editor/markdown-editor-provider.cjs
git commit -m "feat: upgrade markdown editor to continuous live preview"
```

Expected: 连续 Live Preview 有独立提交。

### Task 3: 以测试定义 VSIX manifest 与打包元数据

**Files:**
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/test/vsix-package.test.cjs`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/packaging/vsix-manifest.cjs`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/packaging/content-types.cjs`

**Step 1: 写失败测试**

Run:
```bash
npm.cmd test
```

Expected: VSIX 元数据测试失败，表明 manifest / content types 还不存在。

**Step 2: 实现最小 manifest 生成**

Run:
```bash
npm.cmd test
```

Expected: 打包元数据测试通过。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/test/vsix-package.test.cjs
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/src/packaging
git commit -m "test: define vsix packaging metadata"
```

Expected: manifest 契约独立入库。

### Task 4: 生成并验证可安装 `.vsix`

**Files:**
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/scripts/package-vsix.cjs`
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/package.json`
- Create: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/output/`

**Step 1: 写失败验证**

Run:
```bash
npm.cmd run package
```

Expected: 当前没有打包脚本时失败。

**Step 2: 实现打包脚本并生成 `.vsix`**

Run:
```bash
npm.cmd run package
```

Expected: 在 `output/` 下生成 `.vsix` 文件。

**Step 3: 用本机 CLI 做安装验证**

Run:
```bash
code.cmd --install-extension sessions\\2026-03-25-vscode-md-wysiwyg-plugin\\output\\vscode-markdown-wysiwyg-editor-0.0.1.vsix --force
```

Expected: 标准 VS Code 安装成功。

**Step 4: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/package.json
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/extension/scripts/package-vsix.cjs
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/output
git commit -m "build: generate installable vscode markdown editor vsix"
```

Expected: 可安装包和打包脚本一起入库。

### Task 5: 更新文档并完成最终验证

**Files:**
- Modify: `sessions/2026-03-25-vscode-md-wysiwyg-plugin/README.md`

**Step 1: 运行完整验证**

Run:
```bash
npm.cmd test
npm.cmd run build
npm.cmd run package
git status --short
```

Expected: 功能、语法、打包均通过，只剩预期输出。

**Step 2: 更新使用说明**

Run:
```bash
type README.md
```

Expected: README 说明连续 Live Preview 和 `.vsix` 安装方式。

**Step 3: 提交**

Run:
```bash
git add sessions/2026-03-25-vscode-md-wysiwyg-plugin/README.md
git commit -m "docs: update live preview and vsix usage guide"
```

Expected: 升级后的交付说明完整。

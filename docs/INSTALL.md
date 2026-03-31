# 安装说明

本文档说明如何在 Windows 10 环境下，将本项目打包并安装到 Antigravity 或标准 VS Code 中。

## 1. 前提条件

请先确认：

- Windows 10
- Node.js 20+ 或 22+
- Git
- Antigravity 或 VS Code

建议先验证：

```bat
node -v
npm -v
```

## 2. 先生成最新 VSIX

进入扩展目录：

```bat
cd /d E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution\extension
```

执行：

```bat
npm.cmd test
npm.cmd run build
npm.cmd run package
```

打包完成后，产物会输出到：

`E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution\output\`

## 3. 安装到 Antigravity

### 3.1 使用脚本安装

```bat
cd /d E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution
output\install-antigravity.cmd
```

### 3.2 手动安装

```bat
C:\Users\wwz\AppData\Local\Programs\Antigravity\bin\antigravity.cmd --install-extension output\vscode-markdown-wysiwyg-editor-0.1.1.vsix --force
```

### 3.3 安装后动作

1. 在 Antigravity 中执行 `Developer: Reload Window`
2. 打开任意 `.md` 文件
3. 如未自动接管，执行 `Reopen With...`
4. 选择 `Markdown WYSIWYG Editor`

## 4. 安装到标准 VS Code

### 4.1 使用脚本安装

```bat
cd /d E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution
output\install-vscode.cmd
```

### 4.2 手动安装

```bat
code.cmd --install-extension output\vscode-markdown-wysiwyg-editor-0.1.1.vsix --force
```

如果 `code.cmd` 不在环境变量里，请先把 VS Code CLI 加到 `PATH`。

### 4.3 安装后动作

1. 在 VS Code 中执行 `Developer: Reload Window`
2. 打开任意 `.md` 文件
3. 如未自动接管，执行 `Reopen With...`
4. 选择 `Markdown WYSIWYG Editor`

## 5. 升级已有版本

如果之前已经安装过旧版本：

1. 重新执行 `npm.cmd run package`
2. 重新运行对应安装脚本
3. 最后执行 `Developer: Reload Window`

脚本会自动优先选择 `output\` 中最新版本的 `vscode-markdown-wysiwyg-editor-*.vsix`。

## 6. 常见问题

### 6.1 看不到扩展

- 先执行 `Developer: Reload Window`
- 再到扩展面板搜索 `Markdown WYSIWYG Editor`
- 再打开 `.md` 文件并使用 `Reopen With...`

### 6.2 Markdown 还是原生打开方式

- 右键当前标签页
- 选择 `Reopen With...`
- 选择 `Markdown WYSIWYG Editor`
- 如有旧版本，先卸载旧版再安装新版

### 6.3 图片显示不出来

优先检查：

- 图片是否存在于当前 Markdown 文件目录
- 图片是否存在于当前工作区
- 图片路径是否正确
- 如果使用 `![[image.png]]`，文件是否真实存在

### 6.4 右侧大纲没有内容

至少需要有 Markdown 标题，例如：

```md
# 标题
```

### 6.5 看不到 Raw / 渲染切换按钮

请确认：

- 当前安装的是最新 VSIX
- 已执行 `Developer: Reload Window`
- 当前 `.md` 文件确实由本扩展接管，而不是原生文本编辑器

## 7. 继续阅读

- 项目总览：[../README.md](../README.md)
- 使用说明：[USAGE.md](USAGE.md)
- 发布说明：[PUBLISH.md](PUBLISH.md)

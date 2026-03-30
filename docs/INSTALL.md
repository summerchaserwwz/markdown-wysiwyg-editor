# 安装说明

这个项目已经整理成可分发结构，推荐优先使用 `output` 目录中的一键脚本安装。

## 1. 先生成最新安装包

在下面目录执行：

`E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution\extension`

运行：

```bat
npm.cmd test
npm.cmd run build
npm.cmd run package
```

生成后的安装包位于：

`E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution\output`

## 2. 安装到 Antigravity

方式一：直接双击运行：

`output\install-antigravity.cmd`

方式二：手动命令安装：

```bat
C:\Users\wwz\AppData\Local\Programs\Antigravity\bin\antigravity.cmd --install-extension E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution\output\vscode-markdown-wysiwyg-editor-0.1.0.vsix --force
```

安装完成后：

1. 重新打开 Antigravity，或执行 `Developer: Reload Window`
2. 打开任意 `.md` 文件
3. 如提示打开方式，选择 `Markdown WYSIWYG Editor`

Antigravity 的用户扩展目录是：

`C:\Users\wwz\.antigravity\extensions`

## 3. 安装到标准 VS Code

方式一：直接双击运行：

`output\install-vscode.cmd`

方式二：手动命令安装：

```bat
code.cmd --install-extension E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution\output\vscode-markdown-wysiwyg-editor-0.1.0.vsix --force
```

安装完成后：

1. 重新打开 VS Code，或执行 `Developer: Reload Window`
2. 打开任意 `.md` 文件
3. 如提示打开方式，选择 `Markdown WYSIWYG Editor`

标准 VS Code 的用户扩展目录通常是：

`C:\Users\wwz\.vscode\extensions`

## 4. 常见问题

### 看不到插件

- 先执行 `Developer: Reload Window`
- 再去扩展面板搜索 `Markdown WYSIWYG Editor`
- 再打开 `.md` 文件，使用 `打开方式...`

### 安装了但还是原生预览

- 执行 `Reopen With...`
- 选择 `Markdown WYSIWYG Editor`
- 或先卸载旧版后再执行安装脚本

### output 目录里有多个包

新版打包脚本会清理同名旧版本 `.vsix`。如果仍看到多个历史包，删掉旧包后重新执行：

```bat
npm.cmd run package
```

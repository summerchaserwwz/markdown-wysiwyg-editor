# 安装说明

这个项目目前通过 VSIX 安装，支持：

- Antigravity
- 标准 VS Code

如果你只是想“尽快装上看看效果”，推荐直接使用仓库根目录 `output/` 下的一键脚本。

## 1. 先生成最新 VSIX

进入扩展目录：

```bat
cd /d extension
```

执行：

```bat
npm.cmd test
npm.cmd run build
npm.cmd run package
```

生成后的安装包会输出到：

`..\output\`

## 2. 安装到 Antigravity

### 方式一：双击脚本

直接运行：

`output\install-antigravity.cmd`

### 方式二：命令行安装

```bat
C:\Users\wwz\AppData\Local\Programs\Antigravity\bin\antigravity.cmd --install-extension output\vscode-markdown-wysiwyg-editor-0.1.0.vsix --force
```

安装完成后：

1. 执行 `Developer: Reload Window`
2. 打开任意 `.md` 文件
3. 如果没有自动接管，执行 `Reopen With...`
4. 选择 `Markdown WYSIWYG Editor`

## 3. 安装到标准 VS Code

### 方式一：双击脚本

直接运行：

`output\install-vscode.cmd`

### 方式二：命令行安装

```bat
code.cmd --install-extension output\vscode-markdown-wysiwyg-editor-0.1.0.vsix --force
```

安装完成后：

1. 执行 `Developer: Reload Window`
2. 打开任意 `.md` 文件
3. 如果没有自动接管，执行 `Reopen With...`
4. 选择 `Markdown WYSIWYG Editor`

## 4. 升级已有版本

如果你之前已经装过旧版本：

1. 重新执行 `npm.cmd run package`
2. 再运行对应安装脚本
3. 最后执行 `Developer: Reload Window`

安装脚本会优先安装当前 `output\` 目录里最新的同名 VSIX。

## 5. 常见问题

### 5.1 看不到插件

- 先执行 `Developer: Reload Window`
- 再去扩展面板搜索 `Markdown WYSIWYG Editor`
- 再打开 `.md` 文件，使用 `Reopen With...`

### 5.2 安装了但还是原生预览

- 执行 `Reopen With...`
- 选择 `Markdown WYSIWYG Editor`
- 如果还有旧版本，先卸载旧版再重装

### 5.3 图片显示不出来

优先检查：

- 图片是否在当前文档目录或当前工作区中
- 是否使用了标准 Markdown 图片路径
- 如果是 Obsidian 风格 `![[image.png]]`，文件是否确实存在于工作区

### 5.4 大纲没出现

右侧大纲只会在文档里存在 Markdown 标题时显示内容。至少写一个：

```md
# 标题
```

## 6. 推荐继续阅读

- 项目总览：[README.md](../README.md)
- 详细使用说明：[USAGE.md](USAGE.md)

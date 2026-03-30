# 发布到 GitHub

这份文档说明如何把当前仓库作为公开开源项目发布到 GitHub。

## 1. 前提条件

在执行发布前，请确认：

- 已安装 Git
- 已安装 GitHub CLI：`gh`
- 当前终端能够访问 `github.com`
- 已完成 GitHub 登录：`gh auth login`

如果 `gh auth login` 报连接错误，而不是权限错误，通常说明当前终端 DNS / 网络到 GitHub 不通。

## 2. 当前仓库状态

这个项目已经整理成独立 Git 仓库，并且提交历史按“源码基线 / 开源仓库文档”拆开。

推荐在仓库根目录执行：

```bat
git log --oneline
git status --short
```

确认工作区干净后再推送。

## 3. 自动发布脚本

仓库根目录提供了：

`tools\publish-github.cmd`

默认会创建名为：

`markdown-wysiwyg-editor`

的公共 GitHub 仓库。

执行方式：

```bat
cd /d E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution
tools\publish-github.cmd
```

如果你想自定义仓库名：

```bat
tools\publish-github.cmd my-custom-repo-name
```

## 4. 脚本会做什么

脚本会按顺序执行：

1. 检查 `gh` 是否存在
2. 检查是否已经 `gh auth login`
3. 检查当前目录是否是 Git 仓库
4. 如果已有 `origin`，则直接推送
5. 如果没有 `origin`，则创建一个新的 GitHub 公共仓库并推送

## 5. 手动发布方式

如果你不想用脚本，也可以手动执行：

```bat
gh auth login
gh repo create markdown-wysiwyg-editor --public --source . --remote origin --push
```

## 6. 推送后建议检查

推送成功后，建议检查：

- README 是否正常显示
- License 是否被 GitHub 正确识别
- `docs/INSTALL.md`、`docs/USAGE.md`、`CONTRIBUTING.md` 是否能正常打开
- 仓库首页是否已经显示为公开仓库

## 7. 当前环境里的实际阻塞

如果你正在和我使用同一个 Codex 终端环境，当前环境可能会遇到下面这种错误：

- `gh auth login` 连接不到 `github.com`
- `git ls-remote https://github.com/...` 提示 `getaddrinfo() thread failed to start`
- `nslookup github.com` 无响应

这说明问题在终端的网络 / DNS，不在项目本身。

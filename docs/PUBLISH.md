# 发布到 GitHub

本文档说明如何把当前项目发布为 GitHub 开源仓库，并使用 SSH 作为 Git 传输协议。

## 1. 前提条件

请先确认：

- 已安装 Git
- 已安装 GitHub CLI：`gh`
- 已配置 GitHub SSH Key
- 当前终端可以访问 `github.com`
- 已完成 GitHub CLI 登录

推荐登录方式：

```bat
gh auth login --hostname github.com --git-protocol ssh --web
```

登录完成后建议验证：

```bat
gh auth status
ssh -T git@github.com
```

## 2. 当前项目目录

当前独立项目目录为：

`E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution`

请务必在这个目录里执行 GitHub 发布，而不是在外层工作区根目录执行。

## 3. 发布前检查

进入仓库根目录：

```bat
cd /d E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution
```

检查状态：

```bat
git status --short
git log --oneline -5
```

如果工作区不干净，请先提交。

## 4. 自动创建仓库并推送

仓库根目录提供：

`tools\publish-github.cmd`

默认创建公开仓库：

`markdown-wysiwyg-editor`

执行方式：

```bat
tools\publish-github.cmd
```

如果要指定仓库名：

```bat
tools\publish-github.cmd your-repo-name
```

脚本会完成：

1. 检查 `gh` 是否存在
2. 检查 `gh auth status`
3. 检查当前目录是否为 Git 仓库
4. 如果没有 `origin`，创建公开 GitHub 仓库
5. 自动切换远程地址为 SSH
6. 推送 `main` 分支

## 5. 手动发布方式

如果你不想使用脚本，也可以手动执行：

```bat
gh auth login --hostname github.com --git-protocol ssh --web
gh repo create markdown-wysiwyg-editor --public --source . --remote origin
git remote set-url origin git@github.com:summerchaserwwz/markdown-wysiwyg-editor.git
git push -u origin main
```

## 6. 推送完成后检查

推送成功后建议检查：

- GitHub 首页 README 显示正常
- License 被 GitHub 正确识别
- `docs/INSTALL.md`、`docs/USAGE.md`、`docs/PUBLISH.md`、`docs/RELEASE.md` 均可正常打开
- 仓库默认分支是 `main`
- 远程地址已经是 SSH 格式

## 7. 后续创建 Release

源码推送完成后，可以继续执行：

```bat
tools\create-release.cmd
```

详细说明见 [RELEASE.md](RELEASE.md)。

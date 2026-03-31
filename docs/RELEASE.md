# GitHub Release 发布说明

本文档说明如何把 VSIX 安装包作为 GitHub Release 资产正式发布。

## 1. 为什么需要 GitHub Release

如果你希望别人：

- 直接在 GitHub 页面下载 `.vsix`
- 查看版本更新说明
- 用 tag 对齐源码版本
- 清晰地区分 `0.1.0`、`0.1.1` 等发布节点

那么就应该创建 GitHub Release，而不仅仅是把源码推上去。

## 2. 发布前准备

请先确认：

1. `extension/package.json` 版本号已更新
2. `CHANGELOG.md` 已记录本次版本变更
3. `npm.cmd test`、`npm.cmd run build`、`npm.cmd run package` 全部通过
4. `output\` 中已生成对应版本的 `.vsix`
5. 当前分支已推送到 GitHub

## 3. 自动发布脚本

仓库根目录提供：

`tools\create-release.cmd`

执行方式：

```bat
cd /d E:\codex_playground\sessions\2026-03-30-markdown-live-preview-nord-distribution
tools\create-release.cmd
```

脚本会自动完成：

1. 读取 `extension\package.json` 中的版本号
2. 寻找 `output\` 中对应版本的 VSIX
3. 创建 tag，例如 `v0.1.1`
4. 推送 tag
5. 如果存在 `docs\releases\v0.1.1.md`，则将其用作 release notes
6. 上传 VSIX 作为 GitHub Release 资产

## 4. Release Notes 建议位置

推荐按版本维护单独说明文件：

```text
docs/
└─ releases/
   └─ v0.1.1.md
```

当前版本说明见：

`docs\releases\v0.1.1.md`

## 5. 手动创建 Release

如果你想手动执行：

```bat
git tag v0.1.1
git push origin v0.1.1
gh release create v0.1.1 output\vscode-markdown-wysiwyg-editor-0.1.1.vsix --title "v0.1.1" --notes-file docs\releases\v0.1.1.md
```

## 6. Release 文案建议结构

建议按下面结构组织：

- 版本摘要
- 新增功能
- 样式与交互改进
- 安装方式
- 已知限制

## 7. 发布完成后检查

请确认：

- Release 页面可以正常下载 VSIX
- Release Notes 排版正常
- Tag 名称与源码版本一致
- README 中提到的版本号与 Release 一致

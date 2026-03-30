@echo off
setlocal

rem ==========================================================
rem 一键创建 GitHub 公共仓库并推送当前项目。
rem 前提：
rem 1. 已安装 gh CLI
rem 2. 已执行 gh auth login
rem 3. 当前终端可正常访问 github.com
rem ==========================================================

set "DEFAULT_REPO_NAME=markdown-wysiwyg-editor"
set "REPO_NAME=%~1"

if not defined REPO_NAME (
  set "REPO_NAME=%DEFAULT_REPO_NAME%"
)

where gh >nul 2>nul
if errorlevel 1 (
  echo [ERROR] 未找到 GitHub CLI ^(gh^)
  exit /b 1
)

call gh auth status >nul 2>nul
if errorlevel 1 (
  echo [ERROR] 当前未登录 GitHub，请先执行 gh auth login
  exit /b 1
)

git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  echo [ERROR] 当前目录不是 Git 仓库
  exit /b 1
)

git remote get-url origin >nul 2>nul
if not errorlevel 1 (
  echo [INFO] 已存在 origin，改为直接推送当前 main 分支
  git push -u origin main
  exit /b %errorlevel%
)

echo [INFO] 创建 GitHub 公共仓库：%REPO_NAME%
call gh repo create "%REPO_NAME%" --public --source . --remote origin --push
if errorlevel 1 (
  echo [ERROR] GitHub 仓库创建或推送失败
  exit /b %errorlevel%
)

echo [OK] 仓库已创建并推送完成
endlocal

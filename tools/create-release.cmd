@echo off
setlocal

rem ==========================================================
rem 根据 extension\package.json 当前版本创建 GitHub Release。
rem 约定：
rem 1. tag 命名为 v<version>
rem 2. release notes 放在 docs\releases\v<version>.md
rem 3. VSIX 放在 output\ 下，文件名包含同版本号
rem ==========================================================

set "SCRIPT_DIR=%~dp0"
for %%I in ("%SCRIPT_DIR%..") do set "REPO_ROOT=%%~fI"
set "PACKAGE_JSON=%REPO_ROOT%\extension\package.json"
set "RELEASE_VERSION="
set "TAG_NAME="
set "RELEASE_NOTES="
set "VSIX_FILE="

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

for /f "usebackq delims=" %%V in (`node -p "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8').replace(/^\uFEFF/, '')).version" "%PACKAGE_JSON%"`) do (
  set "RELEASE_VERSION=%%V"
)

if not defined RELEASE_VERSION (
  echo [ERROR] 无法从 package.json 读取版本号
  exit /b 1
)

set "TAG_NAME=v%RELEASE_VERSION%"
set "RELEASE_NOTES=%REPO_ROOT%\docs\releases\%TAG_NAME%.md"

for /f "delims=" %%F in ('dir /b /o:-d "%REPO_ROOT%\output\vscode-markdown-wysiwyg-editor-%RELEASE_VERSION%.vsix" 2^>nul') do (
  if not defined VSIX_FILE set "VSIX_FILE=%REPO_ROOT%\output\%%F"
)

if not defined VSIX_FILE (
  echo [ERROR] 没有找到版本为 %RELEASE_VERSION% 的 VSIX 包
  exit /b 1
)

git -C "%REPO_ROOT%" rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  echo [ERROR] 当前目录不是 Git 仓库
  exit /b 1
)

git -C "%REPO_ROOT%" rev-parse "%TAG_NAME%" >nul 2>nul
if errorlevel 1 (
  git -C "%REPO_ROOT%" tag "%TAG_NAME%"
)

git -C "%REPO_ROOT%" push origin "%TAG_NAME%"
if errorlevel 1 (
  echo [ERROR] Git tag 推送失败
  exit /b %errorlevel%
)

if exist "%RELEASE_NOTES%" (
  call gh release create "%TAG_NAME%" "%VSIX_FILE%" --title "%TAG_NAME%" --notes-file "%RELEASE_NOTES%"
) else (
  call gh release create "%TAG_NAME%" "%VSIX_FILE%" --title "%TAG_NAME%" --generate-notes
)

if errorlevel 1 (
  echo [ERROR] GitHub Release 创建失败
  exit /b %errorlevel%
)

echo [OK] GitHub Release 已创建：%TAG_NAME%
endlocal

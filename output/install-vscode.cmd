@echo off
setlocal

set "SCRIPT_DIR=%~dp0"
set "VSIX_FILE="
set "CODE_CMD="
set "RESOLVED_USERPROFILE=%USERPROFILE%"
set "RESOLVED_LOCALAPPDATA=%LocalAppData%"

if not defined RESOLVED_USERPROFILE (
  set "RESOLVED_USERPROFILE=%HOMEDRIVE%%HOMEPATH%"
)

if not defined RESOLVED_USERPROFILE if defined TEMP (
  rem 当前 CLI 环境可能缺少 USERPROFILE/HOMEDRIVE，改从 TEMP 反推出用户目录。
  for %%I in ("%TEMP%\..\..\..") do set "RESOLVED_USERPROFILE=%%~fI"
)

if not defined RESOLVED_USERPROFILE (
  set "RESOLVED_USERPROFILE=C:\Users\%USERNAME%"
)

if "%RESOLVED_USERPROFILE:~-1%"=="\" (
  set "RESOLVED_USERPROFILE=%RESOLVED_USERPROFILE:~0,-1%"
)

if not defined RESOLVED_LOCALAPPDATA (
  set "RESOLVED_LOCALAPPDATA=%RESOLVED_USERPROFILE%\AppData\Local"
)

rem 将解析结果回写到当前进程环境变量，兼容依赖 USERPROFILE 的上游 CLI。
set "USERPROFILE=%RESOLVED_USERPROFILE%"
set "LocalAppData=%RESOLVED_LOCALAPPDATA%"

for /f "delims=" %%F in ('dir /b /o:-d "%SCRIPT_DIR%vscode-markdown-wysiwyg-editor-*.vsix" 2^>nul') do (
  if not defined VSIX_FILE set "VSIX_FILE=%SCRIPT_DIR%%%F"
)

if not defined VSIX_FILE (
  echo [ERROR] 在 output 目录中没有找到 vscode-markdown-wysiwyg-editor-*.vsix
  exit /b 1
)

where code.cmd >nul 2>nul
if %errorlevel%==0 set "CODE_CMD=code.cmd"

if not defined CODE_CMD if exist "%RESOLVED_LOCALAPPDATA%\Programs\Microsoft VS Code\bin\code.cmd" (
  set "CODE_CMD=%RESOLVED_LOCALAPPDATA%\Programs\Microsoft VS Code\bin\code.cmd"
)

if not defined CODE_CMD (
  echo [ERROR] 没有找到 VS Code CLI ^(code.cmd^)
  exit /b 1
)

call "%CODE_CMD%" --install-extension "%VSIX_FILE%" --force
if errorlevel 1 (
  echo [ERROR] VS Code 安装失败
  exit /b %errorlevel%
)

echo.
echo [OK] 已安装到 VS Code: %VSIX_FILE%
echo [TIP] 请回到 VS Code 执行 "Developer: Reload Window" 后再打开 Markdown 文件查看效果。

endlocal

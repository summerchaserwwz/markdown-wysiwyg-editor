@echo off
setlocal

set "SCRIPT_DIR=%~dp0"
set "VSIX_FILE="
set "RESOLVED_USERPROFILE=%USERPROFILE%"
set "RESOLVED_LOCALAPPDATA=%LocalAppData%"
set "INSTALL_LOG=%TEMP%\markdown-wysiwyg-antigravity-install.log"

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

set "ANTIGRAVITY_CMD=%RESOLVED_LOCALAPPDATA%\Programs\Antigravity\bin\antigravity.cmd"

for /f "delims=" %%F in ('dir /b /o:-d "%SCRIPT_DIR%vscode-markdown-wysiwyg-editor-*.vsix" 2^>nul') do (
  if not defined VSIX_FILE set "VSIX_FILE=%SCRIPT_DIR%%%F"
)

if not defined VSIX_FILE (
  echo [ERROR] 在 output 目录中没有找到 vscode-markdown-wysiwyg-editor-*.vsix
  exit /b 1
)

if not exist "%ANTIGRAVITY_CMD%" (
  echo [ERROR] 没有找到 Antigravity CLI: %ANTIGRAVITY_CMD%
  exit /b 1
)

call "%ANTIGRAVITY_CMD%" --install-extension "%VSIX_FILE%" --force > "%INSTALL_LOG%" 2>&1
set "INSTALL_EXIT_CODE=%errorlevel%"

if exist "%INSTALL_LOG%" type "%INSTALL_LOG%"

if not "%INSTALL_EXIT_CODE%"=="0" (
  goto handle_failed_install
)

goto install_done

:handle_failed_install
findstr /c:"was successfully installed." "%INSTALL_LOG%" >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Antigravity 安装失败
  if exist "%INSTALL_LOG%" del /q "%INSTALL_LOG%" >nul 2>nul
  exit /b %INSTALL_EXIT_CODE%
)

:install_done

echo.
echo [OK] 已安装到 Antigravity: %VSIX_FILE%
echo [TIP] 请回到 Antigravity 执行 "Developer: Reload Window" 后再打开 Markdown 文件查看效果。

if exist "%INSTALL_LOG%" del /q "%INSTALL_LOG%" >nul 2>nul

endlocal

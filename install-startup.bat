@echo off
chcp 65001 >nul

REM 创建开机自启快捷方式
set "SCRIPT_DIR=%~dp0"
set "VBS_PATH=%SCRIPT_DIR%start-background.vbs"
set "STARTUP_DIR=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "SHORTCUT=%STARTUP_DIR%\AI资讯推送.lnk"

if not exist "%VBS_PATH%" (
    echo ❌ 找不到 start-background.vbs
    pause
    exit /b
)

echo 📌 正在添加开机自启...
echo    快捷方式: %SHORTCUT%
echo    目标脚本: %VBS_PATH%

REM 使用 PowerShell 创建快捷方式
powershell -NoProfile -Command ^
  "$ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut('%SHORTCUT%'); $sc.TargetPath = '%VBS_PATH%'; $sc.WorkingDirectory = '%SCRIPT_DIR%'; $sc.Description = 'AI 资讯推送系统 - 后台运行'; $sc.Save()"

if %errorlevel%==0 (
    echo ✅ 已安装开机自启！下次开机自动运行。
) else (
    echo ❌ 安装失败，请以管理员身份运行。
)
echo.

set /p CONFIRM="现在立即启动吗？(Y/N): "
if /i "%CONFIRM%"=="Y" (
    echo 🚀 正在启动...
    start "" "%VBS_PATH%"
    echo ✅ 已启动！有新闻时会弹出桌面通知。
)

echo.
echo 💡 提示：
echo    - 如需停止: 双击 stop-background.bat
echo    - 如需卸载自启: 双击 uninstall-startup.bat
echo.
pause

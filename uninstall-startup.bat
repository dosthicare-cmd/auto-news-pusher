@echo off
chcp 65001 >nul

set "STARTUP_DIR=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "SHORTCUT=%STARTUP_DIR%\AI资讯推送.lnk"

if exist "%SHORTCUT%" (
    del "%SHORTCUT%"
    echo ✅ 已移除开机自启。
) else (
    echo ⚠️  未找到开机自启快捷方式。
)
timeout /t 2 >nul

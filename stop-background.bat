@echo off
chcp 65001 >nul
setlocal

set "PID_FILE=data\pid.txt"

if not exist "%PID_FILE%" (
    echo ⚠️  未找到运行中的 PID 文件，进程可能未启动或已退出。
    pause
    exit /b
)

set /p PID=<"%PID_FILE%"

if "%PID%"=="" (
    echo ⚠️  PID 文件为空，进程可能已退出。
    del "%PID_FILE%" 2>nul
    pause
    exit /b
)

echo 🛑 正在停止 AI 资讯推送 (PID: %PID%)...
taskkill /pid %PID% /f >nul 2>&1
if %errorlevel%==0 (
    echo ✅ 已成功停止。
) else (
    echo ⚠️  进程可能已退出（无法终止 PID: %PID%）
)
del "%PID_FILE%" 2>nul
timeout /t 1 >nul

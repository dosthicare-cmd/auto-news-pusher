' AI 资讯推送系统 - 后台静默启动
' 双击此文件即可在后台运行，不会弹出命令行窗口
' 有新闻时会弹出 Windows 桌面通知，点击通知即可查看

Set objShell = CreateObject("WScript.Shell")
Set objFSO = CreateObject("Scripting.FileSystemObject")

' 获取当前脚本所在目录
strPath = objFSO.GetParentFolderName(WScript.ScriptFullName)

' 静默启动 Node.js（窗口隐藏）
objShell.Run "cmd /c cd /d """ & strPath & """ && node src\index.js", 0, False

' 0 = 隐藏窗口；False = 不等待返回

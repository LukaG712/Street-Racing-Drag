Set WshShell = CreateObject("WScript.Shell")
pythonw = "C:\Users\gosse\AppData\Local\Programs\Python\Python314\pythonw.exe"
scriptPath = Replace(WScript.ScriptFullName, "Launch Game.vbs", "run.py")
WshShell.Run """" & pythonw & """ """ & scriptPath & """", 0, False
Set WshShell = Nothing

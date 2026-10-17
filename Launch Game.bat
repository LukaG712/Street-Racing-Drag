@echo off
REM Silent launcher for Drag Racing game
REM Starts a hidden Python HTTP server and opens the browser automatically
set PYTHONW=C:\Users\gosse\AppData\Local\Programs\Python\Python314\pythonw.exe
start /B "" "%PYTHONW%" "%~dp0run.py"
exit

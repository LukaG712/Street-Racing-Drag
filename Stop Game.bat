@echo off
REM Stop the silent game server
REM Finds and kills the pythonw process running run.py
for /f "tokens=2" %%a in ('tasklist /FI "IMAGENAME eq pythonw.exe" /FO CSV ^| find /i "run.py"') do (
    taskkill /PID %%a /F >nul 2>&1
)
taskkill /F /IM pythonw.exe /FI "WINDOWTITLE eq run.py" >nul 2>&1
REM Fallback: kill all pythonw processes (safe if you only run this game)
taskkill /F /IM pythonw.exe >nul 2>&1
exit

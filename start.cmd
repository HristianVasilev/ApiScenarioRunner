@echo off
cd /d "%~dp0"
if not exist .env (
    echo The .env file is missing. Copy .env.example to .env and fill in the values.
    pause
    exit /b 1
)
rem Opens the page once the server had time to start
start "" /min cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:4600"
call npm start
pause

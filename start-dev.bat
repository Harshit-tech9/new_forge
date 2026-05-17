@echo off
setlocal
cd /d "%~dp0"

set "PYTHON=d:\NewFolder\BD101\myenv\Scripts\python.exe"
if not exist "%PYTHON%" (
  echo Python venv not found at %PYTHON%
  echo Create myenv or edit PYTHON in start-dev.bat
  exit /b 1
)

echo Starting Insight Forge backend on http://127.0.0.1:8001 ...
start "Insight Forge API" cmd /k "cd /d "%~dp0backend" && set PORT=8001 && "%PYTHON%" -m uvicorn main:app --host 127.0.0.1 --port 8001 --reload"

timeout /t 2 /nobreak >nul

echo Starting Insight Forge frontend on http://localhost:5173 ...
start "Insight Forge UI" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Backend:  http://127.0.0.1:8001/api/health
echo Frontend: http://localhost:5173
echo.
echo Note: war_room_app uses port 8000 — Insight Forge uses 8001 to avoid conflicts.
endlocal

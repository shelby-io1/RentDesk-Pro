@echo off
cd /d "%~dp0"

echo =======================================================
echo    RENTDESK PRO - PYTHON FASTAPI LAUNCHER
echo =======================================================

echo [1/2] Building React Frontend...
cd frontend
call npm run build
cd ..

echo.
echo [2/2] Starting Python FastAPI Backend and Launching App...
python run.py

pause

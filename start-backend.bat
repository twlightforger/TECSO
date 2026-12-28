@echo off
cd /d "%~dp0"
if not exist backend\.venv\Scripts\python.exe (
  echo Run setup-windows.bat first.
  pause
  exit /b 1
)
if not exist backend\.env (
  copy backend\.env.example backend\.env
  echo Edit backend\.env and set a private admin password and secret key, then run again.
  pause
  exit /b 1
)
cd backend
.venv\Scripts\python.exe -m app.seed
if errorlevel 1 pause & exit /b 1
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

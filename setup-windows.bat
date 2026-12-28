@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Python Launcher not found. Install Python 3.12 and enable the Python Launcher.
  pause
  exit /b 1
)
py -3.12 --version >nul 2>nul
if errorlevel 1 (
  echo Python 3.12 was not found. Install Python 3.12, then run this file again.
  echo Python 3.15 is not recommended for this project's native dependencies.
  pause
  exit /b 1
)
if not exist backend\.env copy backend\.env.example backend\.env
py -3.12 -m venv backend\.venv
call backend\.venv\Scripts\python.exe -m pip install --upgrade pip
call backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
if errorlevel 1 goto :error
cd frontend
call npm ci
if errorlevel 1 goto :error
cd ..
echo.
echo Setup complete. Edit backend\.env before first use.
echo Then run start-backend.bat and start-frontend.bat in separate terminals.
pause
exit /b 0
:error
echo Setup failed. Read the error above and check Python/npm installation and internet access.
pause
exit /b 1

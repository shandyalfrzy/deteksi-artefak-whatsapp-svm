@echo off
cd /d "%~dp0.."
python --version || exit /b 1
node --version || exit /b 1
python -m venv backend\.venv || exit /b 1
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt || exit /b 1
cd frontend
call npm ci

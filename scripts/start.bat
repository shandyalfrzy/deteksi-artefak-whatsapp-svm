@echo off
cd /d "%~dp0.."
start /b "TracePix API" backend\.venv\Scripts\python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
start "" http://localhost:3000
cd frontend
call npm run dev

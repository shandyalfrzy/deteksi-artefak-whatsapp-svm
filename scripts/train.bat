@echo off
cd /d "%~dp0.."
backend\.venv\Scripts\python -m research.scripts.pipeline train %*

#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
(cd backend && .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000) &
backend_pid=$!
trap 'kill "$backend_pid"' EXIT INT TERM
cd frontend
npm run dev

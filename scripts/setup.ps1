$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$tracePythonCommand = Get-Command python -ErrorAction SilentlyContinue
$tracePythonPath = if ($tracePythonCommand) { $tracePythonCommand.Source } else { Get-ChildItem "$env:LOCALAPPDATA\Programs\Python\Python*\python.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName }
if (-not $tracePythonPath) { throw 'Instal Python 3.11+ terlebih dahulu.' }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Instal Node.js terlebih dahulu.' }
& $tracePythonPath -m venv backend/.venv
if ($LASTEXITCODE) { throw 'Gagal membuat virtual environment.' }
& backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
if ($LASTEXITCODE) { throw 'Gagal memasang dependensi backend.' }
Set-Location frontend
& npm.cmd ci
if ($LASTEXITCODE) { throw 'Gagal memasang dependensi frontend.' }
Write-Host 'Setup selesai. Jalankan scripts/start.bat dari root.'

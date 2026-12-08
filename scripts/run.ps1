param(
    [ValidateSet('real','simulated')][string]$Mode = 'simulated',
    [switch]$NoBrowser,
    [switch]$Check
)
$ErrorActionPreference = 'Stop'
$traceRoot = Split-Path $PSScriptRoot -Parent
$tracePythonPath = Join-Path $traceRoot 'backend\.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $tracePythonPath)) {
    $tracePythonCommand = Get-Command python -ErrorAction SilentlyContinue
    $tracePythonPath = if ($tracePythonCommand) { $tracePythonCommand.Source } else {
        Get-ChildItem "$env:LOCALAPPDATA\Programs\Python\Python*\python.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
    }
}
if (-not $tracePythonPath) { Write-Error 'Python 3.11+ belum ditemukan. Instal Python lalu jalankan ulang.'; exit 1 }
$traceArguments = @((Join-Path $PSScriptRoot 'run.py'), '--mode', $Mode)
if ($NoBrowser) { $traceArguments += '--no-browser' }
if ($Check) { $traceArguments += '--check' }
& $tracePythonPath @traceArguments
exit $LASTEXITCODE

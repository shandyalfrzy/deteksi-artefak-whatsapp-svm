@echo off
title TracePix - Local Launcher
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\run.ps1" %*
if errorlevel 1 (
  echo.
  echo TracePix belum berhasil dijalankan. Lihat pesan di atas.
  pause
)

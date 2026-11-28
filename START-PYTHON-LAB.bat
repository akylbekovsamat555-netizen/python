@echo off
setlocal
cd /d "%~dp0"
where python >nul 2>nul
if not errorlevel 1 (
    python launch.py
) else (
    py -3 launch.py
)
if errorlevel 1 pause

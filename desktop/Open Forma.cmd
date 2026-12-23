@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 (
    python launch.py
) else (
    py -3 launch.py
)
if errorlevel 1 (
    echo Check that Python 3 is installed and Forma is not already running.
    pause
)

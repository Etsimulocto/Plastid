@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel%==0 (
  py -3 launch_plastid_pc.py
) else (
  python launch_plastid_pc.py
)
if errorlevel 1 (
  echo.
  echo Plastid PC could not start. See the message above.
  pause
)

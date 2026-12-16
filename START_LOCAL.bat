@echo off
setlocal
cd /d "%~dp0"
echo [1/3] Downloading official TokWatt v0.1.0 CSV tables...
python pipeline\fetch_source_data.py
if errorlevel 1 goto :error
echo [2/3] Building verified dashboard data...
python pipeline\build_data.py
if errorlevel 1 goto :error
echo [3/3] Installing frontend and starting local server...
cd web
npm install
if errorlevel 1 goto :error
npm run dev
goto :eof
:error
echo.
echo Setup stopped. Read the error above and DATA_NOTES.md.
pause

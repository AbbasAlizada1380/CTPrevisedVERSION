@echo off
REM Starts the CTP backend and frontend, each in its own window.
cd /d "%~dp0"

REM Install any packages that are missing (first run after an update).
if not exist "%~dp0backend\node_modules\socket.io" (
  echo Installing backend packages...
  pushd "%~dp0backend" && call npm install && popd
)
if not exist "%~dp0frontend\node_modules\socket.io-client" (
  echo Installing frontend packages...
  pushd "%~dp0frontend" && call npm install && popd
)

start "CTP backend" cmd /k "cd /d "%~dp0backend" && npm start"
start "CTP frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

REM Give Vite a few seconds, then open the app in the browser.
timeout /t 6 /nobreak >nul
start "" http://localhost:5173

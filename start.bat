@echo off
chcp 65001 >nul
cd /d %~dp0
if "%PORT%"=="" set PORT=3000
if not exist node_modules call npm install
call npm run build
start "" http://localhost:%PORT%
node backend\dist\src\server.js

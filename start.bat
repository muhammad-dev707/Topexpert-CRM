@echo off
chcp 65001 >nul
cd /d %~dp0
if "%PORT%"=="" set PORT=3000
start "" http://localhost:%PORT%
node server.js

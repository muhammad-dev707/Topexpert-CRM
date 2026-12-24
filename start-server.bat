@echo off
chcp 65001 >nul
rem Serverni doimiy ishlatish: to'xtab qolsa 5 soniyadan keyin qayta ishga tushadi.
rem Port standart 3000; boshqasi kerak bo'lsa: set PORT=3077 ni shu qatordan oldin yozing.
cd /d %~dp0
if not exist backend\data mkdir backend\data
if "%PORT%"=="" set PORT=3000
if not exist node_modules call npm install
call npm run build
:loop
node backend\dist\src\server.js >> backend\data\server.log 2>&1
timeout /t 5 /nobreak >nul
goto loop

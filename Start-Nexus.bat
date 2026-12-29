@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 20 or newer from https://nodejs.org then reopen this file.
 pause
 exit /b 1
)
node server.cjs
if errorlevel 1 pause

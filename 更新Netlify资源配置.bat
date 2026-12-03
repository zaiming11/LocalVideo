@echo off
chcp 65001 >nul
cd /d "%~dp0"
node --use-system-ca tools\publish-tvbox-resources.mjs
set "RESULT=%errorlevel%"
pause
exit /b %RESULT%

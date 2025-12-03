@echo off
echo ============================================
echo  Super Tienda - Iniciando servidor...
echo ============================================
cd /d "%~dp0"
echo Directorio actual: %CD%
echo Iniciando Node.js...
node backend/server.js
pause

@echo off
title SOFT-VANN - Construction EXE
echo ==========================================
echo      SOFT-VANN - BUILD WINDOWS EXE
echo ==========================================
echo.
if not exist node_modules (
  echo Installation des dependances...
  call npm install
  if errorlevel 1 goto erreur
)
echo.
echo Construction de l'installateur et de la version portable...
call npm run dist
if errorlevel 1 goto erreur
echo.
echo BUILD TERMINE.
echo Les fichiers EXE sont dans le dossier dist.
pause
exit /b 0
:erreur
echo.
echo ERREUR pendant la construction.
pause
exit /b 1

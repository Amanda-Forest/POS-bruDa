@echo off
chcp 65001 >nul
title SOFT-VANN - Test
cd /d "%~dp0"
echo ==========================================
echo    SOFT-VANN - VERSION DE TEST
echo    Tes vraies donnees ne sont pas touchees.
echo ==========================================
echo.

set "DONNEES=%USERPROFILE%\softvann-test-donnees"
set "BASE_SERVEUR=%USERPROFILE%\softvann-test-serveur.db"
set "JETON=%USERPROFILE%\softvann-test-jeton.txt"

where python >nul 2>nul
if errorlevel 1 (
  echo Python est introuvable. Installe Python depuis python.org puis relance.
  pause
  exit /b 1
)

if not exist "node_modules\electron\dist\electron.exe" (
  echo Premiere fois : installation, quelques minutes...
  call npm install
  if not exist "node_modules\electron\dist\electron.exe" call node node_modules\electron\install.js
)

if exist "%JETON%" goto serveurPret
echo.
echo Premiere fois : creation du compte du TABLEAU DE BORD EN LIGNE.
echo Choisis un nom d'utilisateur et un mot de passe, 8 caracteres minimum.
pushd serveur
:compte
echo.
python -m pos_serveur --base "%BASE_SERVEUR%" creer-admin
if errorlevel 1 (
  echo Recommence.
  goto compte
)
python -m pos_serveur --base "%BASE_SERVEUR%" ajouter-caisse "Caisse 1" > "%JETON%"
popd
:serveurPret

echo.
echo Demarrage du serveur de test (fenetre "Serveur SOFT-VANN")...
start "Serveur SOFT-VANN - ne pas fermer pendant le test" /D "%~dp0serveur" python -m pos_serveur --base "%BASE_SERVEUR%" demarrer --hote 0.0.0.0 --port 8080

echo Ouverture du jeton de la caisse dans le Bloc-notes (a copier dans la pastille de synchro)...
start "" notepad "%JETON%"

echo Ouverture de la caisse de test...
start "" "node_modules\electron\dist\electron.exe" . --user-data-dir="%DONNEES%"

echo.
echo ==========================================
echo  Caisse : premiere connexion admin / admin123
echo  Synchro : adresse http://127.0.0.1:8080 + jeton du Bloc-notes
echo  Tableau de bord en ligne : http://127.0.0.1:8080
echo ==========================================
timeout /t 5 >nul
start "" http://127.0.0.1:8080
pause

@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   Fast-Study : conversion des notes Excel
echo ============================================
echo.
where py >nul 2>nul
if %errorlevel%==0 (
  py -m pip install -q -r outils\requirements.txt
  py outils\convertir_notes.py
) else (
  python -m pip install -q -r outils\requirements.txt
  python outils\convertir_notes.py
)
echo.
echo Si vous voyez "Termine" ci-dessus, envoyez maintenant le dossier "donnees" sur GitHub.
pause

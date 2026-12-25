@echo off
setlocal EnableExtensions
title BeatCut AI - UXP Setup Helper

:: Request administrator rights for Adobe's system-wide UXP Developer setting.
net session >nul 2>&1
if not "%errorlevel%"=="0" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

set "WORK=%TEMP%\BeatCutAI_UXP_Setup"
set "ZIP=%WORK%\BeatCutAI-main.zip"
set "EXTRACT=%WORK%\extract"
set "DEST=%USERPROFILE%\Documents\BeatCutAI-UXP"

echo.
echo ============================================
echo   BeatCut AI - UXP setup helper
echo   For Premiere Pro 25.6 and newer
echo ============================================
echo.
echo This prepares the UXP project for Adobe UXP Developer Tool.
echo It does not remove your existing CEP version.
echo.

if not exist "%WORK%" mkdir "%WORK%"
if exist "%EXTRACT%" rmdir /s /q "%EXTRACT%"
mkdir "%EXTRACT%"

echo [1/4] Downloading project from GitHub...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Invoke-WebRequest -UseBasicParsing 'https://github.com/ahmadabazarivfx-ctrl/BeatCut-AI/archive/refs/heads/main.zip' -OutFile '%ZIP%'"
if errorlevel 1 goto failed

echo [2/4] Extracting project...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Expand-Archive -LiteralPath '%ZIP%' -DestinationPath '%EXTRACT%' -Force"
if errorlevel 1 goto failed

set "SOURCE=%EXTRACT%\BeatCut-AI-main"
if not exist "%SOURCE%\manifest.json" goto failed

echo [3/4] Copying UXP plugin files...
if exist "%DEST%" (
  for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmmss"') do set "STAMP=%%i"
  ren "%DEST%" "BeatCutAI-UXP-backup-%STAMP%" >nul 2>&1
)
mkdir "%DEST%"
copy /y "%SOURCE%\manifest.json" "%DEST%\manifest.json" >nul
copy /y "%SOURCE%\index.html" "%DEST%\index.html" >nul
copy /y "%SOURCE%\main.js" "%DEST%\main.js" >nul
copy /y "%SOURCE%\styles.css" "%DEST%\styles.css" >nul
if not exist "%DEST%\manifest.json" goto failed
if not exist "%DEST%\main.js" goto failed

echo [4/4] Enabling system UXP developer mode...
set "UXPDEV=%CommonProgramFiles%\Adobe\UXP\Developer"
if not exist "%UXPDEV%" mkdir "%UXPDEV%"
> "%UXPDEV%\settings.json" echo { "developer": true }

start "" "%DEST%"
echo.
echo SETUP FILES ARE READY.
echo.
echo IMPORTANT - COMPLETE THESE ONE-TIME STEPS:
echo 1. Install Adobe UXP Developer Tool version 2.2 or newer from Creative Cloud.
echo 2. In Premiere Pro, open Settings ^> Plugins, enable Developer Mode,
echo    then restart Premiere Pro.
echo 3. Open UXP Developer Tool as Administrator.
echo 4. Click Add Plugin and select:
echo    %DEST%\manifest.json
echo 5. Click Load ^& Watch for BeatCut AI.
echo 6. In Premiere, open Window ^> UXP Plugins ^> BeatCut AI.
echo.
echo Your old CEP installation has NOT been deleted.
echo This helper prepares the project; it does not build a CCX installer.
echo.
pause
exit /b 0

:failed
echo.
echo SETUP FAILED. Check your internet connection and try again.
echo The existing CEP installation has not been changed.
pause
exit /b 1

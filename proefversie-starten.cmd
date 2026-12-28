@echo off
title Caravan Ameland, proefversie
cd /d "%~dp0"
rem Draait de proefversie al? Open hem dan alleen.
curl -s -f -o nul -m 3 http://localhost:5173/ameland/
if not errorlevel 1 goto open
echo De proefversie van Caravan Ameland start op.
echo Je browser gaat zo vanzelf open. Laat dit venster open zolang je kijkt.
echo Klaar? Sluit dit venster.
echo.
if not exist node_modules call npm install
call npm run proef -- --open
pause
exit /b
:open
if not defined PROEF_TEST start "" http://localhost:5173/ameland/
echo De proefversie draait al.

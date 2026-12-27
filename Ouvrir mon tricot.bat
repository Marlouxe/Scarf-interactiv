@echo off
title Le tricot de Lola
cd /d "%~dp0"
start "" http://localhost:5178
node serveur.js
if errorlevel 1 pause

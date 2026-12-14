@echo off
chcp 65001 >nul
title EMONEY HD Mobile Web Server
cd /d "%~dp0"
python serve_web.py 8080
pause

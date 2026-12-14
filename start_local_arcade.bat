@echo off
chcp 65001 >nul
title 經典重製遊戲館 - 本機測試伺服器
cd /d "%~dp0"

where python >nul 2>nul
if %errorlevel%==0 (
    python serve_arcade.py 8080
) else (
    where py >nul 2>nul
    if %errorlevel%==0 (
        py -3 serve_arcade.py 8080
    ) else (
        echo 找不到 Python，請先安裝 Python 3 後再試。
    )
)
pause

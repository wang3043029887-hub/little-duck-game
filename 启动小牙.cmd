@echo off
setlocal
chcp 65001 >nul
title Heya 2026.12.22.1
set "PYTHON=%~dp0runtime\python.exe"
if exist "%PYTHON%" (
    "%PYTHON%" -I -B -X utf8 -u "%~dp0launch.py"  %*
) else (
    where py >nul 2>nul
    if errorlevel 1 (
        python -I -B -X utf8 -u "%~dp0launch.py"  %*
    ) else (
        py -3 -I -B -X utf8 -u "%~dp0launch.py"  %*
    )
)
if errorlevel 1 pause

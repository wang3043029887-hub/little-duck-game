@echo off
setlocal
chcp 65001 >nul
call "%~dp0启动小牙.cmd" --lan --phone %*

@echo off
title Seedha Properties - Start All Servers
echo ===================================================
echo   Starting Seedha Properties Platform
echo ===================================================

echo [1/3] Freeing Port 4000 and Starting Backend Server...
powershell -NoProfile -Command "Get-Process -Id (Get-NetTCPConnection -LocalPort 4000 -ErrorAction SilentlyContinue).OwningProcess -ErrorAction SilentlyContinue | Stop-Process -Force"
start "Seedha Backend (Port 4000)" cmd /k "cd /d %~dp0backend && npm run start:dev"

echo [2/3] Starting Admin Dashboard on Port 5173...
start "Seedha Admin Dashboard (Port 5173)" cmd /k "cd /d %~dp0frontend\admin-dashboard && npm run dev"

echo [3/3] Freeing Port 8081 and Starting User App Expo Server (Expo Go + Web)...
powershell -NoProfile -Command "Get-Process -Id (Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue).OwningProcess -ErrorAction SilentlyContinue | Stop-Process -Force"
start "Seedha User App (Expo Go + Web)" cmd /k "cd /d %~dp0frontend && npx expo start --lan --go"

echo.
echo ===================================================
echo   All 3 servers launched in separate windows!
echo   - Backend API:     http://localhost:4000/api/docs
echo   - Admin Dashboard: http://localhost:5173
echo   - User App (Expo): Press 'w' for Web, scan QR for Mobile
echo ===================================================
pause

@echo off
cd /d "%~dp0"
echo Starting Atelier Nord E-Commerce Website...
start "" http://localhost:5173
npm run dev -- --port 5173

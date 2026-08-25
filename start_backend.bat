@echo off
REM ===========================================================================
REM MediScan AI - Backend launcher (Windows)
REM Creates a virtual env (first run), installs deps, starts the API on :8000.
REM First run downloads PyTorch + the ~90 MB DenseNet weights (needs internet).
REM ===========================================================================
cd /d "%~dp0backend"

REM Prefer Python 3.11 - TensorFlow does not support Python 3.12+ yet.
if not exist ".venv\" (
  echo [MediScan] Creating Python 3.11 virtual environment...
  py -3.11 -m venv .venv
  if not exist ".venv\" (
    echo.
    echo [MediScan] ERROR: Could not create a Python 3.11 environment.
    echo   Install Python 3.11 from https://www.python.org/downloads/  then run this again.
    echo   During install, tick "Add python.exe to PATH".
    pause
    exit /b 1
  )
)

call .venv\Scripts\activate

echo [MediScan] Installing / verifying backend dependencies...
pip install -r requirements.txt
if errorlevel 1 (
  echo [MediScan] Dependency install failed. Check your internet connection and Python version ^(3.9-3.11 recommended^).
  pause
  exit /b 1
)

echo.
echo [MediScan] Optional sanity check ^(loads models, runs one inference^):
python selftest.py

echo.
echo [MediScan] Starting backend on http://localhost:8000  (Swagger UI: /docs)
uvicorn main:app --reload --port 8000

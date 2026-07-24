#!/bin/bash
set -e

echo "=== Tanishq Jewelry Demo Startup ==="

# Dependencies are auto-installed from requirements.txt by the Databricks Apps runtime.
# No manual pip install needed.

# Frontend is pre-built and included in backend/static/
# No npm install or build needed at runtime.

# Start FastAPI backend (serves both API and static files)
echo "Starting FastAPI server on port 8000..."
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000

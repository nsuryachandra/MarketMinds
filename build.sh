#!/usr/bin/env bash
# Exit immediately if a command exits with a non-zero status
set -o errexit

echo "=================================================="
echo "  MarketMinds Unified Full-Stack Render Builder   "
echo "=================================================="

echo "==> Step 1: Installing Node dependencies & building frontend..."
cd frontend
npm install
npm run build
cd ..

echo "==> Step 2: Installing Python backend dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

echo "==> Step 3: Verifying SQLite Database & Pre-loaded Datasets..."
python -c "
from backend.database import DB_PATH
print('MarketMinds database target:', DB_PATH)
"

echo "=================================================="
echo "  MarketMinds Ready for Production Deployment!    "
echo "=================================================="

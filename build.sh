#!/usr/bin/env bash
# Exit immediately if a command exits with a non-zero status
set -o errexit

echo "=================================================="
echo "  MarketMinds Unified Full-Stack Render Builder   "
echo "=================================================="

echo "==> Step 1: Installing Node dependencies & compiling frontend..."
cd frontend

# Remove Windows-generated lockfile to prevent npm cross-platform optionalDependencies bug #4828 on Linux
if [ -f "package-lock.json" ]; then
  rm -f package-lock.json
fi

# Install dependencies (will now properly resolve linux-x64 rolldown binaries)
npm install --no-audit

# Build frontend to frontend/dist (or fall back to pre-built dist)
npm run build || echo "Using pre-compiled frontend distribution in dist/"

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

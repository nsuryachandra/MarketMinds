# ----------------------------------------------------
# Stage 1: Build the React / Vite Frontend
# ----------------------------------------------------
FROM node:20-slim AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build

# ----------------------------------------------------
# Stage 2: Python Backend & Unified Production Server
# ----------------------------------------------------
FROM python:3.11-slim
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies
COPY requirements.txt ./
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy backend code, datasets, and docs
COPY backend/ ./backend/
COPY datasets/ ./datasets/
COPY docs/ ./docs/

# Copy compiled frontend SPA dist from Stage 1
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Expose Render PORT
ENV PORT=10000
EXPOSE 10000

# Start unified FastAPI server serving both API and Frontend
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT}"]

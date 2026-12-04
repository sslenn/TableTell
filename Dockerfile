# ==============================================================================
# TableTell Backend — Production Python 3.13 Runtime (FastAPI + DuckDB)
# ==============================================================================
FROM python:3.13-slim

WORKDIR /app

# Install system dependencies (curl for healthchecks, gcc for native wheels if needed)
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy backend application source
COPY backend/ /app/backend/

# Create persistent storage directories matching settings.DATA_LAKE_DIR (/app/backend/data_lake)
RUN mkdir -p /app/backend/data_lake/raw /app/backend/data_lake/processed /app/backend/data_lake/metadata

# Configure runtime environment
ENV PYTHONUNBUFFERED=1 \
    HOST=0.0.0.0 \
    PORT=8000 \
    ENVIRONMENT=production

EXPOSE 8000

# Container healthcheck against FastAPI /api/health
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD curl -f http://localhost:8000/api/health || exit 1

WORKDIR /app/backend

CMD ["python", "run.py"]

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HOST=0.0.0.0 \
    PORT=8000

WORKDIR /app

# Install pinned runtime Python dependencies cleanly first for layer caching.
RUN pip install --no-cache-dir "cryptography==50.0.2" "sarvamai==0.1.49" "Pillow==12.3.0"

# Copy application code and runtime static assets.
COPY . .

# Create a non-root user and writable cache/data directories.
RUN addgroup --system mrdoc && adduser --system --ingroup mrdoc mrdoc \
    && mkdir -p /app/.tts_cache /app/data \
    && chown -R mrdoc:mrdoc /app

USER mrdoc

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", \"8000\")}/api/auth/session', timeout=3)" || exit 1

CMD ["python", "server.py"]

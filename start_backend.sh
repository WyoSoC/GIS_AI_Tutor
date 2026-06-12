#!/usr/bin/env bash
# Start the FastAPI backend
set -e
cd "$(dirname "$0")/backend"
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

#!/bin/bash
cd "$(dirname "$0")"
pip install -q fastapi uvicorn aiofiles
python -m uvicorn api:app --host 0.0.0.0 --port 8000

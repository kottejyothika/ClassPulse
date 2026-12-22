#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
[ -d .venv ] || python3 -m venv .venv
source .venv/bin/activate
[ -f .env ] || python setup.py
pip install -q -r backend/requirements.txt
(cd frontend && npm ci && npm run build)
echo 'Open http://localhost:5050 and register as Teacher with this private invitation'
grep '^STAFF_CODE=' .env
python backend/run.py

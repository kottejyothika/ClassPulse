set -eu
STAFF_CODE=invite DATABASE_URL=sqlite:// python backend/run.py >/tmp/flask.log 2>&1 &
server=$!
trap 'kill $server' EXIT
sleep 2
python tests/browser.py

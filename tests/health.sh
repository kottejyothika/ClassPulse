set -eu
python backend/run.py &
server=$!
cd frontend
node node_modules/vite/bin/vite.js --host 127.0.0.1 --strictPort &
client=$!
trap 'kill $server $client' EXIT
sleep 3
curl -fsS http://127.0.0.1:5173/api/health | grep true
npm run build

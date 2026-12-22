# Build log
## M1
Created backend/run.py, backend/requirements.txt, frontend package files, vite.config.js, index.html, src/main.jsx, README, environment template and ignore rules. Follow README startup and check curl http://localhost:5173/api/health. The initial shell only checks connectivity.
## M2
Added SQLAlchemy enrollment, session roster snapshots, teacher corrections, QR and OpenCV counts in backend/run.py, frontend/src/Media.jsx and tests/test_flow.py. Run python -m pytest and use Attendance after enrolling students. Blank-frame check passed. Counts cannot verify identity and the interface is integrated in M5.
## M3
Added local Web Audio processing in Media.jsx and signal.js plus aggregate storage in run.py. Run node tests/audio.mjs and python -m pytest. Synthetic silence, in-band and out-of-band tests passed. Use Engagement on HTTPS or localhost. Speech-band energy includes other sounds.
## M4
Added prompts, responses and session analysis to backend/run.py. Run python -m pytest and POST /api/ai/analyze while signed in. Tests cover three submissions, hidden answer keys, missing inputs and normalized weights. Scores describe participation only.
## M5
Added dashboard, mobile navigation, light and dark themes, account forms, attendance and engagement controls, session charts, reports, student search, recommendations and deletion in frontend/src/main.jsx, style.css and backend/run.py. Added tests/browser.py, tests/ui.sh, setup.py, Dockerfile, .dockerignore, docker-compose.yml and README. Run the README test commands. Production frontend build, API integration, CSV/PDF signatures, duplicate rejection, isolated student check-in, simulated camera and microphone and a mobile poll submission passed. Browser automation followed the QR destination directly. No optical scan or physical classroom trial was performed.

## Scope and deployment status
The local SQLite build was exercised. Compose configuration validated. The Cloud disk ran out of room during the PostgreSQL image pull. Full Docker/PostgreSQL operation and external hosting are unverified. No public deployment was made.

Each staff login owns one classroom. Students join one roster per account. Teachers and administrators share the same permissions within their own room. Subject is a session field. Users share a role-based table, and prompts and responses cover all activity types. Notifications and recommendations are generated from current data. There is no persistent notification archive or site-wide administration. Schema initialization uses SQLAlchemy create_all without versioned upgrades. Analysis uses transparent rules and arithmetic. No trained attention model is involved. Reports use standard PDF fonts with limited Unicode coverage. The UI is designed for small classes, with periodic polling and full session history retrieval.

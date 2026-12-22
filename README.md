# ClassPulse AI
**Quick start** — Install Python 3.12 and Node 24, then run `bash start.sh` on Linux or macOS. Open http://localhost:5050 and use the teacher code printed in your terminal.


A classroom participation and attendance app. React, Vite, Tailwind, Recharts and Lucide run in the browser. Flask serves the compiled site and same-origin JSON API. SQLAlchemy supports SQLite and PostgreSQL. See [the build log](MILESTONES.md) for checks and limitations.

## Start on Linux or macOS

Use Python 3.12 and Node 24. Run from the extracted ClassPulse directory.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python setup.py
(cd frontend && npm ci && npm run build)
python backend/run.py
```

Open http://localhost:5050. Run setup.py once per new installation. It generates a private .env and refuses to overwrite existing credentials. In the original Cloud workspace this file already exists. For hot reload keep Flask running and run `cd frontend && npm run dev` in a second terminal. Vite proxies /api to Flask. Always use one origin for the classroom.

## Walk through a lesson

1. Choose Get started, Teacher and enter the STAFF_CODE from .env. Name the classroom. Admin uses ADMIN_CODE and has the same classroom-level controls.
2. Under Students, share only the class code. Register a student in another browser profile before starting attendance. Use synthetic names for testing. Teachers can also create student accounts.
3. Refresh, open Attendance and start a named session. Scan the QR from a signed-in student device or open the copied link in the student profile. A phone needs a reachable HTTPS address. Localhost links work only on the same machine. The token remains valid until the session closes and can be forwarded. Verify the roster manually.
4. Publish polls, quizzes or activities in Engagement. For quizzes enter the correct choice first, separated from other choices by vertical bars. Students see shuffled choices. Results refresh every 12 seconds or on Refresh.
5. Close the session under Attendance. Review Recommendations and Reports. Select a student for a personal export. Days use the selected session date. Weekly and monthly filters cover 7 and 30 days ending on the selected date. Open sessions include pending marks in the denominator.
6. Use Delete session on closed sessions to erase their marks, prompts, responses and sensor summaries. Schedule `flask --app backend.run purge` daily to delete sessions older than RETENTION_DAYS by creation date. Accounts remain until separately removed by the database operator.

## Privacy and interpretation

Obtain institutional approval and participant consent before enabling sensors. The camera sends a small JPEG every 1.7 seconds for transient OpenCV detection. The server stores the latest count only. Faces can be missed or double counted. No recognition or automatic assignment to individuals. The microphone computes average dBFS and a speech-band energy threshold locally, saving cumulative averages about every three seconds while enabled. Restarting replaces the last sampling window. No raw audio upload. Both sensors stop on leaving the module. Polls and activities are linked to accounts and visible to staff.

For each activity type the rate is responses divided by roster size times number of prompts of that type, expressed as a percentage. The score is the weighted mean of available rates (quiz 40, poll 30, activity 30). No valid opportunities yields a dash. Quiz accuracy uses submitted quiz answers. Attendance and optional sensor data appear beside the score. No attention inference. Recommendations are deterministic rules with visible thresholds.

## Deployment

Run `python setup.py` if .env is missing, then `docker compose up --build`. Visit http://localhost:8000. Compose uses PostgreSQL 16 and a named volume. Use `docker compose down` to stop and retain data. For a network with a private CA, build with `docker build --secret id=ca,src=/etc/ssl/certs/ca-certificates.crt -t classpulse-app .` and start with `docker compose up --no-build`.

For a hosted service, deploy the Dockerfile to a private Render web service with managed PostgreSQL. Use port 8000, HTTPS, health path /api/health, and set the environment below in the provider's secret manager. Flask serves frontend/dist, so no cross-origin API URL is needed. For separate static hosting, proxy /api/* on the frontend domain to the HTTPS backend preserving cookies and paths. Build with npm ci and npm run build in frontend. Publish frontend/dist. Never publish .env. For a direct production process run `gunicorn --preload -w 2 -b 0.0.0.0:8000 backend.run:app` after the frontend build.

| Variable | Purpose |
|---|---|
| SECRET_KEY | Random persistent Flask signing secret, shared by all workers |
| STAFF_CODE, ADMIN_CODE | Private registration invitations. Rotate after onboarding |
| DATABASE_URL | sqlite:///pulse.db locally or postgresql+psycopg://USER:PASSWORD@HOST/DB?sslmode=require for managed PostgreSQL |
| PG_PASSWORD | Random hex password for local Compose only. Compose overrides DATABASE_URL |
| SECURE_COOKIE | Set to 1 for HTTPS and 0 for local HTTP |
| RETENTION_DAYS | Positive integer for scheduled purge, default 180 |

Initial schema creation is automatic for empty databases. Existing columns are never altered. Back up data and introduce versioned migrations before changing schema. Production rollout requires a privacy review, rate limiting, restricted network access, backup policies and credential recovery procedures. Avoid request-body logging. Use a test classroom first.

## Tests

With the virtual environment active, run the following from the project root. The UI test expects Chromium at /usr/bin/chromium and port 5050 free.

```sh
python -m pip install pytest playwright
python -m pytest -q
node tests/audio.mjs
bash tests/health.sh
bash tests/ui.sh
```

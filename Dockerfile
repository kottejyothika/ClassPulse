FROM node:24-slim AS build
WORKDIR /web
COPY frontend/ .
RUN --mount=type=secret,id=ca NODE_EXTRA_CA_CERTS=/run/secrets/ca npm ci && npm run build
FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN --mount=type=secret,id=ca if [ -f /run/secrets/ca ]; then export PIP_CERT=/run/secrets/ca; fi; pip install --no-cache-dir -r requirements.txt
COPY --chown=10001 backend/ backend/
COPY --from=build --chown=10001 /web/dist frontend/dist
RUN mkdir -p backend/instance && chown 10001 backend/instance
USER 10001
EXPOSE 8000
CMD ["gunicorn","--bind","0.0.0.0:8000","--preload","--workers","2","backend.run:app"]

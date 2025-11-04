Server API for job importer.

Steps:
1. cd server
2. npm install
3. copy .env.example to .env and edit
4. Start Redis and MongoDB
5. npm run dev (to start API)
6. npm run worker (to start worker process)

Endpoints:
- POST /fetch to trigger a fetch + enqueue run
- GET /health

Bonus / local dev notes:
- Enable mock feeds by setting `USE_MOCK_FEEDS=true` in `.env` (or via docker-compose). Mock endpoints mounted at `/mock/feed1` and `/mock/feed2`.
- Real-time updates: connect to `GET /sse/imports` to receive server-sent events when import logs change.

Docker-compose quick start (from repo root):

```powershell
docker-compose up --build
```

This will start MongoDB, Redis, server (with mock feeds), and client. Server listens on port 4000, client on 3000.


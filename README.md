# Job Importer

Scaffold for a scalable job importer using Redis (BullMQ), MongoDB (Mongoose), and Next.js admin UI.

See `docs/architecture.md` for design decisions.

Folders:
- /server - backend API, fetcher, queue producer and worker
- /client - Next.js admin UI

Quick start (development):
1. Copy `.env.example` to `.env` in `/server` and fill values.
2. Start MongoDB and Redis (docker-compose recommended).
3. From `/server`: npm install && npm run dev
4. From `/client`: npm install && npm run dev

Docker quick start (from repo root):

```powershell
docker-compose up --build
```

This will start MongoDB, Redis, server (with mock feeds enabled) and the client.


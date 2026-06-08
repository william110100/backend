# Yellow Chat — Backend

The NestJS API for Yellow Chat: JWT auth with refresh rotation, projects,
conversations, messages, and a streaming chat endpoint backed by Google Gemini.
Ownership is enforced in every query (a resource you don't own returns 404).

## Tech stack

- **NestJS 11** + **TypeScript**
- **MongoDB** via **Mongoose 9** (four collections, all scoped by `user_id`)
- **Redis** (ioredis) — revocable refresh tokens + rate limiting
- **Auth** — `@nestjs/jwt` + `passport-jwt`, `bcrypt`, httpOnly refresh cookie
- **Validation** — `class-validator` / `class-transformer`, `joi` env validation
- **Rate limiting** — `@nestjs/throttler` (Redis-backed)
- **Health** — `@nestjs/terminus` (Mongo + Redis liveness)
- **LLM** — native Google Gemini API, with timeout / retry / backoff; **SSE** streaming

## Project layout

```
src/
  main.ts app.module.ts app.setup.ts   bootstrap (helmet, global prefix, pipes, guards)
  config/         joi env validation + typed configuration
  common/         decorators, guards, filters, interceptors, pipes, utils
  redis/          @Global Redis module + service
  health/         GET /health (Mongo + Redis)
  auth/           register / login / refresh / logout / me, JWT strategy, token service
  users/          user schema + service (bcrypt; never returns the hash)
  projects/       projects CRUD + schema (system_prompt)
  conversations/  conversations CRUD + schema (ownership-in-query)
  messages/       message schema + service (history for the LLM)
  chat/           thin controller → ChatService (authorize, persist, orchestrate)
  llm/            Gemini provider wall (resilience: timeout, retry, jitter) — no DB
```

## Run locally

Requires a MongoDB and Redis (e.g. `docker compose up -d` from the repo root).

```bash
yarn install
cp .env.example .env     # set MONGO_URI, REDIS_URL, JWT secrets, GEMINI_API_KEY
yarn start:dev           # http://localhost:8080  (watch mode)
```

Other scripts: `yarn build` (compile to `dist/`), `yarn start:prod`
(`node dist/main`). Get a Gemini key at <https://aistudio.google.com/apikey>;
generate JWT secrets with `openssl rand -hex 32` (a different value for each).

## Deploy via Docker

The `Dockerfile` is a multi-stage build (separate prod-deps stage) that runs as a
non-root user on port **8080**, with a `HEALTHCHECK` against `/health`.

```bash
docker build -t yellow-chat-backend .
docker run -p 8080:8080 --env-file .env yellow-chat-backend
```

In production it is built and served as the `backend` service in the root
`docker-compose.yaml`, with Mongo/Redis URLs and `PORT` injected by compose.

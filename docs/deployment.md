# Deployment

`backend/` and `frontend/` are two separate deployable units. Neither reads files from the other or from the repository root, so each folder can be built, tested and deployed on its own server.

## Contract between them

- Runtime: HTTP only. By default the browser calls `/api` on the web address and Next.js forwards it to `BACKEND_URL` (one origin, no CORS). Direct mode: set `NEXT_PUBLIC_API_URL` at build time and `WEB_ORIGIN` on the API (CORS).
- Build time: `frontend/openapi.json` is a committed copy of the API description. The front-end types and validation in `frontend/src/generated` are generated from it (`npm run generate:types`), so the front-end builds without the backend folder.
- After changing a route or a model in the backend, run `make openapi` in `backend/`. It rewrites `frontend/openapi.json` and regenerates the client. Commit both and keep the hand-written enums in `frontend/src/constants/api.enums.ts` in step.

## Backend (server A)

Needs Postgres 16 and, if you use it, a CRM endpoint (`CRM_URL`) and an LLM provider (Ollama or OpenAI).

```
cd backend
docker build -t email-agent-api .
docker run -d --name email-agent-api -p 4010:4010 --env-file .env email-agent-api
```

Required environment (see `.env.example`): `NODE_ENV=production`, `API_PORT`, `WEB_ORIGIN` (the public address of the front-end, exactly), `DATABASE_URL`, `CRM_URL`, `LLM_PROVIDER` and its model settings, `MAILBOX_*` / encryption key values from your `.env`. The container creates the schema on start (`setup_db`) and serves `/api/health`. `DATA_DIR`, `EVAL_DIR` and `DEMO_DIR` default to the folders baked into the image. Put it behind HTTPS.

Run the agent worker as a second container with `AGENT_MODE=separate` and the command `python -m email_agent.worker` if you want to scale it apart.

## Front-end (server B)

```
cd frontend
docker build --build-arg BACKEND_URL=https://api.example.com -t email-agent-web .
docker run -d --name email-agent-web -p 3010:3010 email-agent-web
```

`BACKEND_URL` is compiled into the proxy rules (rebuild when the API address changes). `NEXT_PUBLIC_API_URL` is only for direct mode and is also compiled in. The image is a Next.js standalone server (`node server.js`, port 3010). Without Docker: `npm ci && npm run build && npm run start`.

## Checks before a release

- Backend: `make verify` in `backend/`.
- Front-end: `npm run verify` in `frontend/`, plus `npm run e2e` against a running API.
- Both: `make check` (code-review scanner).

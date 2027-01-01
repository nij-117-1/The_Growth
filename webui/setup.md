# Setup: Growth webui

This guide covers installing, configuring, running and deploying the Growth web app in `webui/`. Read it with [dependency.md](dependency.md), which lists every package and service.

For the app's structure, the sign-in rules and the admin features, see [README.md](README.md) and [AUTH_ADMIN.md](AUTH_ADMIN.md). This guide does not repeat them.

## Prerequisites

- Node.js 20.9 or newer, as stated in `README.md`. The Docker image uses Node 24. See [dependency.md](dependency.md#runtime-and-tools).
- npm. The repo has `package-lock.json`, so use npm.
- Docker with the Compose plugin, only if you deploy with Docker.
- `pnpm`, only if you use `run-web.sh`. See the troubleshooting section.
- `openssl`, to generate the secrets listed under Configuration.

## Install

Run these from the `webui/` folder, in this order.

1. Create the local settings file from the template. The template is `webui/.env.example`. Fill in the values yourself (see Configuration).

   ```bash
   cp .env.example .env.local
   ```

2. Install the packages from `package-lock.json`.

   ```bash
   npm install
   ```

   `npm install` also builds the native `bcrypt` module. The Dockerfile uses `npm ci` instead.

Optional, from `webui/`:

- `npm run hash-password -- "<password>"` prints a bcrypt hash. It is defined in `package.json` and run by `scripts/hash-password.mjs`. Use the output as `passwordHash` in a user record, or as input to `INITIAL_ADMIN_PASSWORD_HASH_BASE64`.
- `npm run new:subapp -- <slug> ["Title"]` scaffolds a new subapp (see `README.md`).

## Configuration

Set these in `webui/.env.local`. The app reads `.env.local` through `npm run dev` and `npm start`. Docker Compose and `docker run --env-file` read the same file.

Placeholders below are for illustration only. Do not copy values from `.env.example` or `.env.local` into docs or chats.

### Required or strongly recommended

- **`JWT_SECRET`**: signs the session tokens.
  - Required in production. Without it, or with a placeholder that starts with `replace-with`, the server refuses to start (`src/instrumentation.ts`).
  - In development, if it is not set, the code uses a built-in development secret (`src/features/auth/lib/jwt.ts`). Set it anyway.
  - Generate a value with: `openssl rand -hex 32`.
  - Placeholder: `<random hex from openssl rand -hex 32>`.
- **`AI_ENCRYPTION_KEY`**: encrypts per-user AI API keys and MCP tokens (AES-256-GCM).
  - Required before any user can save an AI key. If it is missing, saving fails with an error that names this variable (`src/features/ai/lib/crypto.ts`).
  - Generate a value with: `openssl rand -base64 32`.
  - Placeholder: `<random base64 from openssl rand -base64 32>`.
  - Do not change it after keys are saved. Stored keys cannot be decrypted with a new value.

### Where the data lives

- **`DATA_DIR`**: root folder for every JSON file and local database the app writes.
  - Optional. Default: `data`, resolved against the current working directory (`src/lib/data-dir.ts`).
  - Docker sets it to `/app/data` (`Dockerfile`).
- **`USERS_JSON_PATH`**: optional. The user file when `USER_DB_TYPE` is `json`. Default: `users.json` under `DATA_DIR`.
- **`AI_SETTINGS_JSON_PATH`**: optional. The encrypted AI settings file. Default: `ai-settings.json` under `DATA_DIR`.
- **`USER_DATA_DIR`**: optional. Per-user feature data, in one folder per username. Default: `user-data` under `DATA_DIR`.
- **`AGENTS_JSON_PATH`**: optional. Agent definitions. Default: `agents.json` under `DATA_DIR`.
- **`A2A_AGENTS_JSON_PATH`**: optional. Agent-to-agent definitions. Default: `a2a-agents.json` under `DATA_DIR` (`src/features/agent-builder/lib/a2a-agent-store.ts`).
- **`AGENT_MEMORY_DB_PATH`**: optional. The LibSQL file for agent memory and threads. Default: `mastra.db` under `DATA_DIR`.

### Sign-in and user store

- **`USER_DB_TYPE`**: `mongo` selects MongoDB for users. Any other value, or unset, uses the JSON file. Default: `json` (`src/features/auth/lib/user-store.ts`).
- **`MONGODB_URI`**: connection string for the MongoDB server.
  - Required when `USER_DB_TYPE=mongo`.
  - Also read for agent traces. Reading traces without it raises an error that names this variable (`src/features/agent-builder/lib/trace-store.ts`).
  - No default.
- **`MONGODB_DB_NAME`**: database name for users. Default: `ai_studio` (`src/features/auth/lib/mongo-db.ts`).
- **`BCRYPT_ROUNDS`**: bcrypt work factor for new password hashes. Default: `12`. Used by the server and by `scripts/hash-password.mjs`.
- **`TRUST_PROXY`**: set to `true` only behind a proxy that overwrites `X-Forwarded-For`. Turns on per-IP sign-in and registration limits. Default: off (`src/features/auth/lib/client-ip.ts`).
- **`INITIAL_ADMIN_USERNAME`**: username for the first admin. Optional. Used only when the user store has no accounts. Invalid usernames are logged and skipped (`src/features/auth/lib/bootstrap-admin.ts`).
- **`INITIAL_ADMIN_PASSWORD`**: plain first password for that admin. Optional. Hashed on creation. The admin must change it at first sign-in.
- **`INITIAL_ADMIN_PASSWORD_HASH_BASE64`**: optional alternative to `INITIAL_ADMIN_PASSWORD`. A bcrypt hash, base64-encoded. Use it because a bare hash cannot go in `.env` (`AUTH_ADMIN.md`).
- **`INITIAL_ADMIN_EMAIL`**: optional. Default: `admin@localhost`.

Remove the `INITIAL_ADMIN_*` password lines after the first sign-in (`AUTH_ADMIN.md`, `.env.example`).

### AI

- **`AI_CALLS_PER_MINUTE`**: optional. Limit on model calls per user per minute. Default: `30`. Invalid or zero values fall back to the default (`src/features/ai/lib/llm.ts`).
- **`ASSISTANT_EMBEDDING_MODEL`**: optional. Name of an embedding model on the same endpoint as the light model. When set, the page assistant matches by meaning. When unset, it matches by words (`src/features/assistant/lib/embeddings.ts`).
- **`OTEL_EXPORTER_OTLP_ENDPOINT`**: optional. OpenTelemetry collector address for agent traces (`src/features/agent-builder/lib/tracing.ts`). No default.
- **`AGENT_TRACE_DB_NAME`**: optional. MongoDB database for agent traces. Default in code: `factory-agent-trace`. `.env.example` shows `agent_traces`, so check which one you want.

### Search and features

- **`SEARXNG_API_URL`**: optional. Base URL of the shared SearXNG search instance. It has no trailing slash. Default in code: `http://127.0.0.1:8888` (`src/features/utilities/web-search/lib/searxng.ts`). Used by Web Search and by the trends and news search. The URL must be reachable from the machine that runs the app.
- **`READER_MAX_MB`**: optional. Largest PDF a user can upload to the reader, in megabytes. Default: `100` (`src/features/reader/lib/store.ts`).

### Other values in the templates (not read by the app code)

These names appear in `.env.example`, `docker-compose.yml`, or the Kubernetes files, but no `process.env` read for them exists in `src` or `scripts`. Do not rely on them until someone wires them up:

- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_CORE_API_URL`
- `CORE_API_KEY`
- `NEXT_PUBLIC_APP_MODE` (passed as a Docker build argument only)

`src/lib/env.ts` reads `NEXT_PUBLIC_LOCAL_OIDC_URL`, `NEXT_PUBLIC_CLIENT_ID`, `NEXT_PUBLIC_APP_URL`, and `AUTH_CLIENT_SECRET`. No file imports that module, so those values have no effect. Do not set them as part of the app's configuration.

### Build arguments (Docker)

- **`NEXT_PUBLIC_APP_URL`**: baked into the browser bundle at build time. Docker Compose default: `http://localhost:3000`. Pass it as a build argument (`Dockerfile`, `docker-compose.yml`).
- **`NEXT_PUBLIC_APP_MODE`**: same rule. Default: empty.

### Set by the platform, not by you

- `NODE_ENV`, `NEXT_RUNTIME`, `NEXT_TELEMETRY_DISABLED`, `PORT`, `HOSTNAME`: set by Node, Next.js or the Dockerfile. Set `PORT` only if you need a different port in the container.

### Sharing scripts (developer use)

These apply only to `scripts/share.sh` and `scripts/share-gate.mjs`:

- **`APP_PORT`**: port of the app behind the gate. Default in `share-gate.mjs`: `3994`.
- **`SHARE_PORT`**: port of the login gate. Default: `8787`.
- **`TESTERS_FILE`**: file listing testers, one `username:password` per line. Default: `.share-testers`.

Docker Compose also uses `APP_PORT`, for the host port. Its default there is `3000`.

## First run

1. Make sure `DATA_DIR` exists and is writable. If you leave it unset, the app uses `webui/data`. The app creates files inside it when a feature writes to them. The JSON store creates missing folders on write (`src/features/auth/lib/json-db.ts`).

2. Decide how the first admin gets in. Use one of these two routes.

   - **From environment variables.** Set `INITIAL_ADMIN_USERNAME` and either `INITIAL_ADMIN_PASSWORD` or `INITIAL_ADMIN_PASSWORD_HASH_BASE64`, then start the app. If the user store has no accounts, the app creates an active admin with the role `admin` and `mustChangePassword` set. Nothing happens if the variables are unset (`src/features/auth/lib/bootstrap-admin.ts`, `AUTH_ADMIN.md`).
   - **By hand.** Register through the `/register` page. New registrations are created with the role `user` and `active: false` (`src/features/auth/actions/register.ts`). Then edit that user record in the user store and set `"active": true` and `"roles": ["admin"]`, as `README.md` describes.

3. Sign in at `/login` with that user. The login page is `src/app/login/page.tsx`.

The app creates these folders and files under `DATA_DIR` as features are used. The names below come from the code. They are not created by this setup step, and none of them should be opened or edited by hand:

- `users.json` (the user store, default name)
- `ai-settings.json`
- `admin-audit.jsonl` (admin audit log)
- `announcement.json`
- `db.json`, `roadmaps.json`, `learning-projects.json`, `memory-sets.json`, `memory-questions.json`, `practice-simulator.json`, `practice-simulators.json`, `interview-profiles.json`, `joke-coach-saved.json`, `pages-seeded.json`
- Folders: `tutor/`, `one-percent/`, `skill-architect/`, `speech-cache/`, `arxiv-chat/`, `arxiv-text/`
- `user-data/<username>/` (one folder per user, with `notes/`, `canvas/`, `agent-memory/`, `reader/`, and other feature folders)

With the default settings these sit in `webui/data/`. That folder holds real user data. Back it up, and check that `webui/.gitignore` excludes it before you commit.

## Run and check

### Development

From `webui/`:

```bash
npm run dev
```

- The command runs `next dev -H 0.0.0.0 -p 8010` (`package.json`).
- The app listens on **port 8010** on all interfaces. `README.md` says port 3000. Use the port in `package.json`.
- Open `http://localhost:8010/login` in a browser.
- Expected result: the login page loads. Signing in with a user that exists and is active opens the app.

### Production without Docker

From `webui/`:

```bash
npm run build
npm start
```

- `npm start` runs `next start` with the default port, which is **3000**.
- Set `NODE_ENV=production` in the environment, and set `JWT_SECRET` to a real value first. The server refuses to start otherwise (see Configuration).
- A quick check: `curl -I http://localhost:3000/login` should return a success or redirect status, not an error.

### Helper script (`run-web.sh`)

`run-web.sh` in `webui/` wraps the same commands. It reads `APP_MODE` (`dev` or `prod`), `APP_PORT`, and `APP_HOST`. It defaults to dev mode on port `12064`. It calls `pnpm`, not npm. Read [dependency.md](dependency.md#open-questions) before you use it.

## Docker

All commands run from `webui/`.

### Build and run with Docker alone

```bash
docker build -t growth-webui:latest .
docker run --env-file .env.local -p 3000:3000 -v "$PWD/data:/app/data" growth-webui:latest
```

- The image is built in three steps: dependencies, build, and runtime (`Dockerfile`). The runtime image runs as the `node` user (uid 1000) and exposes port 3000.
- The container health check requests `http://127.0.0.1:3000/` and treats any status below 500 as healthy (`Dockerfile`).
- Mount `./data` to `/app/data`. All persistent data lives there.

### Docker Compose

```bash
mkdir -p data && sudo chown -R 1000:1000 data
docker compose up -d --build
docker compose logs -f web
docker compose down
```

- The compose file is `webui/docker-compose.yml`. The service is named `web`, the container is named `growth-webui`, and the image is `growth-webui:latest` (`docker-compose.yml`).
- It reads `.env.local` if the file exists. It is optional in the compose file.
- The host port is `APP_PORT` (default `3000`) and it maps to container port `3000`.
- The `data` folder must be writable by uid 1000, or the app cannot write its files (the compose file header says so).
- Logs are kept at 10 MB per file, with 3 files.

### Kubernetes

The manifests are in `webui/k8s/`:

- `namespace.yaml`: namespace `growth`.
- `configmap.yaml`: config map `growth-config`.
- `secret.example.yaml`: an example secret file. The deployment reads a secret named `growth-secrets`. Create your own copy. Do not commit real values.
- `deployment.yaml`: deployment `growth-webui`, one replica (the configmap comment says the data store supports only one writer). Container port `3000`. Mounts the volume at `/app/data`.
- `service.yaml`, `ingress.yaml`: service and ingress for the deployment.
- `pvc.yaml`: volume claim `growth-data`, 5 Gi.
- `kustomization.yaml`: ties the files together. Its image name is a placeholder.

Check the manifests before you apply them. Do not copy any value from them into docs.

## Troubleshooting

These are problems the code reports itself. Each message is quoted from the source file named.

- **Server will not start in production: "JWT_SECRET must be set to a private random value in production. Generate one with: openssl rand -hex 32"**
  - Raised by `src/instrumentation.ts`. Set `JWT_SECRET` to a random value, then restart.
- **Saving an AI key fails: "AI_ENCRYPTION_KEY is not set. Add it to .env before saving AI credentials."**
  - Raised by `src/features/ai/lib/crypto.ts`. Set `AI_ENCRYPTION_KEY`, then restart.
- **Reading agent traces fails: "MONGODB_URI is required to read agent traces."**
  - Raised by `src/features/agent-builder/lib/trace-store.ts`. Set `MONGODB_URI`, or leave trace reading unused.
- **Startup log: "[bootstrap-admin] INITIAL_ADMIN_USERNAME is not valid"**
  - Raised by `src/features/auth/lib/bootstrap-admin.ts`. The code then skips creating the admin. Fix the username and restart.
- **`run-web.sh` exits: "pnpm is not installed. Please install it first: https://pnpm.io/installation"**
  - Raised by `run-web.sh`. Install `pnpm`, or run `npm run dev` or `npm start` directly.
- **Sign-in paused for 15 minutes after five wrong passwords.** `AUTH_ADMIN.md` documents this. An admin can unlock the account.
- **A broken `users.json` is reported as an error, not read as an empty list.** `AUTH_ADMIN.md` documents this. Fix or restore the file from a backup. Do not delete it to reset the accounts.
- **Data may fail to write in Docker if `data` is not owned by uid 1000.** The compose file header gives the fix (`sudo chown -R 1000:1000 data`).

## Open questions

- The port differs in three places: `package.json` dev uses `8010`, `README.md` and the Dockerfile use `3000`, and `run-web.sh` uses `12064`. The `APP_PORT` default of `3994` in `scripts/share-gate.mjs` is a fourth value. Not resolved by the code.
- `run-web.sh` calls `pnpm`, and the repo has only an npm lockfile. Not confirmed which one is intended.
- `run-web.sh` sets `PORT` and `HOST`, but `npm run dev` hard-codes `-p 8010`. Not confirmed whether the script's port takes effect.
- `AGENT_TRACE_DB_NAME`: `.env.example` suggests `agent_traces`, the code defaults to `factory-agent-trace`.
- The Docker image, the compose file and the Kubernetes manifests were not built or run for this guide.
- The first-run folder list comes from reading `dataPath` and `dataLocationFromEnv` calls. I did not start the app to confirm the files appear.
- I did not open `webui/data/` or `webui/.env.local`.

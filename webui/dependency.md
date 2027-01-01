# Dependencies: Growth webui

This file lists what the web app needs to run and build: the runtime and tools, the npm packages (with the version declared in `package.json`), the system packages, and the external services. For how to install and run it, see [setup.md](setup.md).

Versions below are the ranges declared in `webui/package.json`. The exact versions that get installed are pinned in `webui/package-lock.json`.

## Runtime and tools

- **Node.js**
  - Declared in: `webui/README.md` ("Requires Node.js 20.9 or newer").
  - `package.json` has no `engines` field.
  - `webui/Dockerfile` and `webui/docker-compose.yml` build on `node:24-bookworm-slim` (Node 24).
  - `@types/node` is declared as `^20`.
- **npm**
  - The lockfile is `webui/package-lock.json`, so npm is the package manager for `npm install` and `npm ci` (used in the Dockerfile).
  - No `pnpm-lock.yaml` or `yarn.lock` exists in `webui/`.
  - `webui/run-web.sh` checks for and calls `pnpm`. That does not match the npm lockfile (see Open questions).
- **TypeScript**: `typescript` `^5` (dev). Project config is `webui/tsconfig.json`.

## Runtime dependencies (`dependencies` in package.json)

Grouped by job. Each line gives the declared version and what the code uses it for. Usage was checked by searching `webui/src` and `webui/scripts` for the import.

### Framework and core

- `next` `^16.2.12`: the App Router framework, server actions, and the `next dev`, `next build`, and `next start` commands. Used across `src/app`.
- `react` `19.2.4` and `react-dom` `19.2.4`: UI rendering. Pinned to an exact version, not a range.
- `next-themes` `^0.4.6`: light and dark theme switching (`src/components/ui/sonner.tsx` and the theme provider).
- `zod` `^4.4.3`: validates input at server action and API boundaries, and defines the structured-output schemas for AI calls.
- `@hookform/resolvers` `^5.4.0`: connects zod schemas to react-hook-form (`src/lib/zod-resolver.ts`).
- `react-hook-form` `^7.76.1`: form state (`src/components/ui/form.tsx` and feature forms).
- `clsx` `^2.1.1` and `tailwind-merge` `^3.6.0`: class-name helpers in `src/lib/utils.ts` (the `cn()` helper).
- `class-variance-authority` `^0.7.1`: component variants in `src/components/ui/*`.
- `uuid` `^14.0.0`: creates record IDs (`src/features/reader/components/ReaderView.tsx`).

### UI components and styling

- `radix-ui` `^1.4.3`: accessible primitives behind the shadcn/ui components in `src/components/ui/`.
- `lucide-react` `^1.16.0`: icons (used in about 700 files).
- `sonner` `^2.0.7`: toast notifications.
- `framer-motion` `^12.40.0`: declared, no import found in `src` or `scripts`. See Notes.
- `@use-gesture/react` `^10.3.1`: declared, no import found. See Notes.
- `react-markdown` `^10.1.0`, `remark-gfm` `^4.0.1`, `remark-math` `^6.0.0`, `rehype-katex` `^7.0.1`: render Markdown with tables and math (`src/components/ui/markdown-content.tsx`).
- `katex` `^0.19.1`: math styling, imported as `katex/dist/katex.min.css` in `markdown-content.tsx`.
- `react-syntax-highlighter` `^16.1.1`: code blocks (`src/components/ui/code-block.tsx`).
- `@tailwindcss/typography` is a dev dependency, see below. It is loaded in `src/app/globals.css` with `@plugin`.
- `tw-animate-css` `^1.4.0`: imported in `src/app/globals.css`.
- `shadcn` `^4.7.0`: imported in `src/app/globals.css` (`shadcn/tailwind.css`). The CLI itself is not run by the app.
- `tailwindcss-animate` `^1.0.7`: declared, no import found. See Notes.
- `chart.js` `^4.5.1`: charts (for example `src/features/tools/daily-schedule/components/InsightsView.tsx`).
- `mermaid` `^12.4.1`: renders diagrams in agent traces (`src/features/agent-builder/components/traces/trace-diagrams.tsx`).
- `@xyflow/react` `^13.1.0`: node canvas for the mind map (`src/features/mindmap/components/MindMapCanvas.tsx`).
- `@dagrejs/dagre` `^3.1.5`: automatic graph layout for the mind map (`src/features/mindmap/lib/layout.ts`).
- `qrcode.react` `^4.2.0`: declared, no import found. See Notes.
- `lucide` `^1.21.0`: declared, no import found (the app uses `lucide-react`). See Notes.

### Editors

- `@uiw/react-codemirror` `^4.25.10`: the note editor component (`src/features/notes/components/NoteEditor.tsx`).
- `@codemirror/view` `^6.43.0`, `@codemirror/autocomplete` `^6.20.4`, `@codemirror/language` `^6.12.3`, `@codemirror/lang-markdown` `^6.5.0`: editor pieces used by the notes editor (`editor-extensions.ts`, `live-preview.ts`).
- `@monaco-editor/react` `^4.7.0`: declared, no import found.
- `@uiw/codemirror-themes` `^4.25.10`: declared, no import found.
- `codemirror` `^6.0.2`: declared, no import found as a package (the app imports the `@codemirror/*` pieces).
- `@codemirror/commands` `^6.10.3` and `@codemirror/lint` `^6.9.6`: declared, no import found.
- `react-simple-code-editor` `^0.14.1`, `prismjs` `^1.30.0`, `highlight.js` `^11.11.1`, `rehype-highlight` `^7.0.2`, `github-markdown-css` `^5.9.0`: declared, no import found.

### Drag, drop and layout

- `@dnd-kit/core` `^6.3.1`, `@dnd-kit/sortable` `^10.0.0`, `@dnd-kit/utilities` `^3.2.2`: declared, no import found.

### Data and storage

- `mongodb` `^7.10.0`: the MongoDB driver for the user store (`src/features/auth/lib/mongo-db.ts`) when `USER_DB_TYPE=mongo`. Also used for agent traces (`src/features/agent-builder/lib/trace-store.ts`).
- `@mastra/libsql` `^1.34.0`: the LibSQL file store for agent memory (`src/features/agent-builder/lib/mastra-runtime.ts`).
- `fast-xml-parser` `^5.8.0`: parses RSS feeds (`src/features/utilities/rss/lib/rss-parser.ts`).

### Authentication and security

- `bcrypt` `^6.0.0`: password hashing and checking (`src/features/auth/actions/login.ts`, `src/features/auth/lib/password.ts`, and `scripts/hash-password.mjs`). It is a native module, so its install step compiles or fetches a native binary.
- `jose` `^6.2.3`: signs and verifies the JWT session cookie (`src/features/auth/lib/jwt.ts`).
- `dompurify` `^3.4.17` is not a direct dependency. It is pinned in `overrides` (see Notes).

### AI

- `ai` `^7.1.5`: the Vercel AI SDK. Used in about 45 files for model calls and streaming.
- `@ai-sdk/react` `^4.0.201`: React hooks for the AI SDK chat UI (`src/features/agent-builder/components/chat/conversation.tsx`).
- `openai` `^7.74.0`: the OpenAI-compatible client used for model calls (`src/features/ai/lib/structured.ts`, and about 16 files). Per-user profiles set the `baseURL` (`src/features/ai/lib/llm.ts`).
- `@mastra/core` `^1.89.0`: agent framework (`src/features/agent-builder/lib/memory-tools.ts`).
- `@mastra/ai-sdk` `^1.12.3`: bridges Mastra agents to the AI SDK (`src/features/agent-builder/actions/chat-actions.ts`).
- `@mastra/memory` `^1.44.0`: agent memory and threads (`src/features/agent-builder/lib/mastra-runtime.ts`).
- `@mastra/mcp` `^2.13.0`: connects agents to MCP servers (`src/features/agent-builder/lib/mcp-tools.ts`).
- `@mastra/observability` `^1.25.1` and `@mastra/otel-exporter` `^1.6.5`: agent tracing and OpenTelemetry export (`src/features/agent-builder/lib/tracing.ts`).

### PDF and documents

- `pdfjs-dist` `^6.5.438`: renders and reads PDFs in the reader (`src/features/reader/components/ReaderView.tsx`).
- `@cantoo/pdf-lib` `^2.11.1`: writes and edits PDFs for export (`src/features/reader/lib/export.ts`).
- `jspdf` `^4.2.1`, `html2canvas` `^1.4.1`, `html-to-image` `^1.11.13`: declared, no import found.
- `pptxgenjs` `^4.0.1`: declared, no import found.

### Other

- `ts-dedent` `^2.2.0`: declared, no import found.

## Development dependencies (`devDependencies` in package.json)

These are used to build, lint and type-check. They are not needed at run time. The Docker build installs them, then runs `npm prune --omit=dev` before it copies the runtime image.

- `next` build pipeline and ESLint:
  - `eslint` `^9.39.5` and `eslint-config-next` `^16.3.0`: `npm run lint` (config in `webui/eslint.config.mjs`).
  - `typescript` `^5`: `npx tsc --noEmit -p .` (the default check in `AGENTS.md`).
- Styling build:
  - `tailwindcss` `^4` and `@tailwindcss/postcss` `^4`: used by `webui/postcss.config.mjs`.
  - `@tailwindcss/typography` `^0.5.19`: loaded by `@plugin` in `src/app/globals.css`.
- Type packages: `@types/node` `^20`, `@types/react` `^19`, `@types/react-dom` `^19`, `@types/react-syntax-highlighter` `^15.5.13`, `@types/bcrypt` `^6.0.0`.
- `babel-plugin-react-compiler` `^1.0.0`: not referenced in `next.config.ts` or `postcss.config.mjs`. See Notes.
- `eslint-config-next`: see above.

## Overrides (package.json `overrides`)

These force a version of a nested package. Each one is set in `package.json`, but the reason is not written in the file.

- `dompurify` `^3.4.17`: forces this version for every copy in the tree. The reason is not written in the repo. `AUTH_ADMIN.md` and the code do not mention it.
- `@tailwindcss/typography` → `postcss-selector-parser` `^6.1.5`: forces a version for the typography plugin's nested dependency. The reason is not written in the repo.
- `pptxgenjs` → `image-size` `^2.0.4`: forces a version for the nested dependency of `pptxgenjs`. The reason is not written in the repo.
- `remark-math` → `micromark-extension-math` `^3.1.0`: forces a version for the math parser used by `remark-math`. The reason is not written in the repo.

## System packages

From `webui/Dockerfile`:

- Base image: `node:24-bookworm-slim` (Debian bookworm, slim). The Dockerfile installs no extra apt packages.
- The image runs as the `node` user (uid 1000) and exposes port 3000.
- The build runs `npm ci`, then `npm run build`, then `npm prune --omit=dev`.

From `webui/docker-compose.yml`:

- Uses the same Dockerfile (`build: context: .`).
- Needs Docker with the Compose plugin. Data is bind-mounted from `./data`. The container runs as uid 1000, so `./data` must be writable by it.

From `webui/run-web.sh`:

- Needs `pnpm` on the `PATH`. It exits if `pnpm` is missing.
- Needs the `package.json` file in the current folder.
- Runs `pnpm install` if `node_modules` is missing.

From `webui/k8s/`:

- Kubernetes manifests (`namespace.yaml`, `configmap.yaml`, `secret.example.yaml`, `deployment.yaml`, `service.yaml`, `ingress.yaml`, `pvc.yaml`, `kustomization.yaml`). The deployment uses a 5 Gi volume claim for `/app/data` and is set to one replica.

## External services

Model providers are not set by environment variables. Users add them in the AI settings screen, where each profile holds a base URL and an API key. The server encrypts the keys with `AI_ENCRYPTION_KEY`. An admin can also store a shared key in the AI settings file.

- **Model providers (OpenAI-compatible endpoints)**: optional. Needed only for AI features. Configured per user or per admin in the app, not by env. Related variables are `AI_ENCRYPTION_KEY` (required before users can save keys) and `AI_CALLS_PER_MINUTE` (optional rate limit).
- **SearXNG (web search)**: optional. Needed for Web Search and the trends/news search. Variable: `SEARXNG_API_URL`.
- **MongoDB**: optional, unless `USER_DB_TYPE=mongo`, in which case it is required. Variables: `MONGODB_URI` (required for the mongo store, and for agent traces if you want them there), `MONGODB_DB_NAME` (optional, default `ai_studio`), `AGENT_TRACE_DB_NAME` (optional, for traces).
- **OpenTelemetry collector**: optional. Variable: `OTEL_EXPORTER_OTLP_ENDPOINT`.
- **SMTP or email**: none. The app has no email sending. AUTH_ADMIN.md says there is no email, so there is no self-service password reset.
- **Tunnel for sharing (`scripts/share.sh`)**: optional, developer use only. It uses `cloudflared` if installed, otherwise `ssh` to localhost.run.

## Notes

- **Declared but no import found** in `src` or `scripts`: `framer-motion`, `@use-gesture/react`, `tailwindcss-animate`, `lucide`, `qrcode.react`, `@monaco-editor/react`, `@uiw/codemirror-themes`, `codemirror`, `@codemirror/commands`, `@codemirror/lint`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `react-simple-code-editor`, `prismjs`, `highlight.js`, `rehype-highlight`, `github-markdown-css`, `jspdf`, `html2canvas`, `html-to-image`, `pptxgenjs`, `ts-dedent`. Check each one again before you remove it, because a CSS or config file may load it in a way this search did not find.
- **Imported but not declared**:
  - `server-only` (used in `src/config/navigation-areas.ts`, `src/features/ai/lib/structured.ts`, and `src/features/ai/lib/crypto.ts`). It is not in `package.json`, so it comes in only as a transitive dependency.
  - `@codemirror/state` (used in `src/features/notes/components/NoteEditor.tsx`, `live-preview.ts`, and `task-keys.ts`). It comes in only as a transitive dependency of the CodeMirror packages.
  - `jiti` is used by the `node -e "require('jiti')..."` test command (see `AUTH_ADMIN.md`). It is not declared.
- `webui/src/lib/env.ts` reads `NEXT_PUBLIC_LOCAL_OIDC_URL`, `NEXT_PUBLIC_CLIENT_ID`, `NEXT_PUBLIC_APP_URL`, and `AUTH_CLIENT_SECRET`. No file imports it, so those values are not used by the app.
- The `scripts/create-subapp.mjs` generator is run by `npm run new:subapp`.
- `tsconfig.tsbuildinfo` and `.next/` are build outputs, not dependencies.

## Open questions

- `run-web.sh` uses `pnpm`, but the repo has only an npm lockfile. Unclear which package manager is intended.
- `run-web.sh` sets `PORT` and `HOST`, but the `dev` script hard-codes `-p 8010`, so the `APP_PORT` default of `12064` in the script may not apply. `README.md` says port 3000.
- `webui/README.md` states Node 20.9+. The Docker image uses Node 24. Unclear which one is the supported version.
- The `babel-plugin-react-compiler` dev dependency may be used by a config file I did not find. Not confirmed.
- `framer-motion`, `@use-gesture/react`, and the other "no import found" packages may be used through a dynamic import or a string path. I searched the text and found none.
- The Docker and Kubernetes builds were not run. Nothing was installed or built for this document.

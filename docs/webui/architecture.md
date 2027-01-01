# Growth web UI: architecture and topography

This document describes how the web UI in `webui/src` is put together: where things live, how a request becomes a page, how people sign in and how their data is kept apart, how AI calls are made, and how to change it safely. It is written from the code. Where the code and the docs disagree, or a point could not be confirmed, it is listed under [Open questions](#16-open-questions).

Terms used below:

- **App Router**: Next.js's file-based router. A folder under `webui/src/app` with a `page.tsx` file becomes a URL.
- **Route group**: a folder name in brackets, such as `(authenticated)`. It groups routes and shares a layout, but does not appear in the URL.
- **Server component**: a React component that runs only on the server. It can read files and cookies. It is the default in the App Router.
- **Client component**: a component that starts with the `"use client"` directive and runs in the browser.
- **Server action**: an async function that starts with `"use server"`. A client component calls it like a function, but it runs on the server.
- **Route handler**: a `route.ts` file that answers HTTP requests directly (GET, POST and so on).
- **Master subject**: the skill a person is working in at the moment. Records are scoped to it (see section 5).
- **Catalogue**: the list of apps, their categories and their addresses, defined in code and summarised in `docs/APP_CATALOGUE.md`.

## 1. Title and summary

Growth is a personal web app for learning, practice and everyday life tools. Each person signs in with a username and password and gets their own data: notes, tasks, logs, progress and the AI model profiles they set up. The apps are grouped into categories (Think, Communicate, Language, Create, Learn, Remember, Test yourself, Wellbeing, Work and money, Organise, Personal, General and Other). Some of them call AI models to generate, mark or coach.

Sources for this purpose:

- `README.md` (repository root) says: "The Platform to make you Grow in life".
- `docs/APP_CATALOGUE.md` lists 136 apps in 13 categories, 177 sub-apps, tabs and modes, and 30 built-in agents.
- `webui/AGENTS.md` does not state the product purpose. It is guidance for people and agents who change the UI.
- The app's display name is `APP_NAME` = "Growth" in `webui/src/lib/site.ts`. Its tagline there is "Build and ship internal AI tools faster", which does not match the README. See open questions.

The app runs as one Next.js server (`next dev` on port 8010, see section 14). Data is stored in JSON files under a data folder, or optionally in MongoDB for accounts (section 6).

## 2. Directory topography

The tree below shows `webui/src` to three levels. Folders under `features/` are listed in full after it.

```text
webui/src
├── app/                          Routes (App Router). 261 page.tsx files in total
│   ├── layout.tsx                Root layout: fonts, theme, toaster, tooltips
│   ├── page.tsx                  Root page (/)
│   ├── login/page.tsx            Sign-in page
│   ├── register/page.tsx         Registration page
│   ├── (authenticated)/          Every signed-in page (route group)
│   │   ├── layout.tsx            Auth check, navbar, main region
│   │   ├── template.tsx          Re-runs the account check on each navigation
│   │   ├── error.tsx, not-found.tsx, loading.tsx
│   │   ├── [...catchAll]/        Catch-all that calls notFound()
│   │   ├── admin/                Admin pages (pages, users, settings, billing)
│   │   ├── dashboard/            Dashboard (Overview or By skill)
│   │   ├── personal/ think/ learn/ practice/ ...   One folder per area
│   │   └── general/rss/read/route.ts   One route handler inside this group
│   └── api/                      13 route handlers (route.ts)
├── features/                     45 feature folders (listed below)
│   └── <feature>/                actions/, components/, lib/, hooks/, types
├── components/
│   ├── ui/                       Shared UI primitives (button, dialog, tabs and so on)
│   ├── layout/                   AreaShell, subapp sidebar, pin button, sidebar preference
│   └── providers/                ThemeProvider
├── config/
│   └── navigation-areas.ts       Sidebar items for each area
├── lib/
│   ├── data-dir.ts               Where data files live (DATA_DIR)
│   ├── env.ts                    Zod check of four env variables (no importers found)
│   ├── validate.ts               safeParse helper with a label
│   ├── action-result.ts          ActionResult type and UserFacingError
│   ├── request-path.ts           Header name that carries the current path
│   ├── site.ts                   APP_NAME and APP_TAGLINE
│   ├── db/pages-db.ts            Reads and writes the stored page list (db.json)
│   └── (other helpers: utils, seed, markdown-cards, keyboard, ...)
├── hooks/                        use-mobile, useLocalStorage, usePhoneViewport
├── proxy.ts                      Passes the current path to server code (no auth decision)
├── instrumentation.ts            Runs once at server start (secret check, first admin)
└── page_layout.md                Layout guidelines for pages
```

### 2.1 Feature folders under `src/features/`

Each line gives the folder name and its purpose. The purpose is read from the folder's main files and header comments. Folder sizes are counts of all files in the folder, including tests.

- `activity-log` (16 files): the activity log and level and area stats on the Focus dashboard, plus Quest look settings.
- `admin-console` (3): status panels for the admin settings and billing pages (`status.ts`, `status-list.tsx`).
- `agent-builder` (211): "Build with AI" agents, with their setup, skills, prompts, memory, traces, approvals and A2A pages.
- `ai` (19): model profiles, encrypted API keys, the model resolver (`getLlmForCurrentUser`) and the structured-output runner (`runStructured`).
- `announcement` (4): an admin-only announcement text (empty text removes it).
- `assistant` (7): ranks pages by how close their text is to what a person typed, and optional meaning-based ranking.
- `auth` (35): sign-in, registration, sign-out, session cookie, captcha, password rules, throttling, audit, user management.
- `body` (25): body, sleep and timer tracking under `personal/body`.
- `career` (24): the CV builder and career pages under `work/career`.
- `chat-rooms` (13): chat rooms where AI agents take turns; server actions and the room turn logic.
- `chat` (1): the one Chat app and its modes (`features/chat/lib/chat-modes.ts`).
- `common` (12): shared states and layout pieces, such as `NotFoundPage`.
- `dashboard` (18): the Overview dashboard, category cards, quote, pending tasks and promises; the dashboard view choice.
- `device-day` (3): the device's calendar day, sent in a cookie, so server code does not use the server clock.
- `example` (2): the starter sub-app layout and its sidebar.
- `goal` (6): the one short form for a person's goal, used on `/start` and as a card.
- `growth` (20): the weekly review recap, which answers three questions about the reviewed week.
- `gym` (402): the practice hub: journey, progress, daily session, maths, memory, studio, think, stego and coach pieces.
- `identity` (4): the navbar, the user menu and the identity guard `validateIdentity()`.
- `learning` (600): learning tools such as roadmap, memory helper, key points, tutor, topic of the day, arXiv, trends and course builder. Its `features/learning/lib/structured.ts` wraps the AI runner for learning features.
- `linguistic` (244): language tools such as words, sounds, numbers, roleplay, language tester, word of the day and reply helpers.
- `master-subject` (20): the active master subject (skill) record, its scope check `inMasterSubjectScope` and the prompt block that carries it to the model.
- `masteradmin` (8): the admin Page Manager that creates, edits and removes rows in the stored page list.
- `menu-hubs` (6): the category hub pages for General and Personal.
- `mindmap` (4): a shared mind-map canvas built on React Flow.
- `money` (25): money practice and budget tools under `money/practice` and `personal/budget`.
- `navigation` (33): navbar, breadcrumbs, search, the navigation index, pins, recent pages and the app catalogue in `features/navigation/lib/app-categories.ts`.
- `notes` (43): private Markdown notes with folders, search, trash, links and images, stored per person.
- `pages` (8): the page type and the default page list in `data/pages.ts`.
- `path` (123): the Path area: coach, map, known skills, mastery, recovery, scores, situations and today.
- `people` (16): planning a hard conversation in five steps, rehearsing it and recording how it went.
- `practical` (10): pure rules for the trip checklist (input schema and state updates).
- `practice` (608): practice tools such as debate, negotiation, flattery trainer, daily task, story bank, speech rehearsal and testing portal.
- `promise-land` (20): turns a goal or promise into the next step for today.
- `reader` (33): a book reader with questions to the model, saved words (My Words) and export.
- `sessions` (8): per-account tool sessions; the owner always comes from the signed-in identity.
- `settings` (5): settings helpers (setup hints, account security, appearance, tabs).
- `skill-workspace` (38): skill boards, the skill focus, the "By skill" dashboard and the app manager chat.
- `skills-page` (3): the skills list page.
- `today` (4): the "What should I do today?" panel with the one next step.
- `tools` (200): everyday tools such as tasks, reminders, brain dump, food diary, nutrition, recipes, daily schedule, counters and habits.
- `user-data` (2): safe read-modify-write helpers for the JSON files behind per-user stores (`features/user-data/lib/json-file.ts`, `features/user-data/lib/user-data-store.ts`).
- `utilities` (170): web search, RSS, text to speech, vision converter, charts, diagrams, markdown viewer, live transcription and AI detector.
- `voice` (13): microphone and speech controls for any screen (`index.ts`).

### 2.2 Top-level folders

#### `src/app`

- **Purpose**: the routes. Every URL the person can open is a `page.tsx` here (261 in total, including root, login and register). Route handlers (14 `route.ts` files) also live here.
- **Why it exists**: Next.js App Router decides URLs and layouts from this folder structure. Pages are thin: they check identity, read data, and pass it to client components.
- **Parent**: `webui/src`. Nothing above it imports from it.
- **Key dependents**: none in code. Browsers and the Next.js runtime use it.
- **Critical files**: `app/layout.tsx`, `app/(authenticated)/layout.tsx`, `app/(authenticated)/template.tsx`, `app/(authenticated)/error.tsx`, `app/(authenticated)/not-found.tsx`, `app/(authenticated)/[...catchAll]/page.tsx`, `app/(authenticated)/dashboard/page.tsx`.

#### `src/features/*`

- **Purpose**: one folder per tool or area (45 folders, section 2.1). Each keeps its own server actions, components, lib code and types.
- **Why it exists**: so a change to one tool stays in one folder, and tests sit next to the code they test.
- **Parent**: `webui/src`. Imported by `app/` pages, by `components/`, by `config/` and by other features.
- **Key dependents**: almost every page under `app/(authenticated)/`. The identity guard (`features/identity/lib/auth-guard.ts`) is imported by most features that store data.
- **Critical files**: `features/identity/lib/auth-guard.ts`, `features/auth/lib/jwt.ts`, `features/ai/lib/llm.ts`, `features/ai/lib/structured.ts`, `features/user-data/lib/json-file.ts`, `features/navigation/lib/app-categories.ts`, `features/master-subject/lib/scope.ts`.

#### `src/components`

- **Purpose**: shared UI. `ui/` holds primitives and shared pieces such as `markdown-content.tsx`. `layout/` holds the area shell, the sub-app sidebar, the pin button and the sidebar preference. `providers/` holds the theme provider.
- **Why it exists**: so the same controls look and behave the same on every page.
- **Parent**: `webui/src`.
- **Key dependents**: every page and feature.
- **Critical files**: `components/ui/button.tsx`, `components/ui/markdown-content.tsx`, `components/layout/area-shell.tsx`, `components/layout/subapp-sidebar.tsx`, `components/providers/ThemeProvider.tsx`.

#### `src/lib`

- **Purpose**: shared helpers that do not belong to one feature: where data lives, the env check, validation, the action result type, and the path header name.
- **Why it exists**: one place for the cross-cutting pieces.
- **Parent**: `webui/src`.
- **Key dependents**: features, server actions and route handlers.
- **Critical files**: `lib/data-dir.ts` (the single place that decides the data folder), `lib/action-result.ts` (the `ActionResult` type and `UserFacingError`), `lib/validate.ts`, `lib/request-path.ts`, `lib/db/pages-db.ts`.

#### `src/config`

- **Purpose**: the sidebar items for each area, in `navigation-areas.ts`. Areas are Learning, Practice, Linguistic, Tools, Utilities, Gym, Path and Admin.
- **Why it exists**: the file header says it is the single source of truth for every area sidebar. To add, rename or regroup a link, edit this file.
- **Parent**: `webui/src`. It is a client-safe module.
- **Key dependents**: the area layouts and `components/layout/area-shell.tsx`.
- **Critical files**: `config/navigation-areas.ts`.

#### `src/hooks`

- **Purpose**: three shared React hooks: `use-mobile.ts`, `useLocalStorage.ts` and `usePhoneViewport.ts`.
- **Why it exists**: responsive behaviour and browser storage are needed by many components.
- **Parent**: `webui/src`.
- **Key dependents**: components under `components/` and `features/`.
- **Critical files**: `hooks/usePhoneViewport.ts`, `hooks/useLocalStorage.ts`.

#### `src/proxy.ts`

- **Purpose**: copies the request path into a header called `x-pathname` (the name is in `lib/request-path.ts`) so that server code can send the person back to the page they asked for after sign-in. The file's own comment says it "does not authorise anything".
- **Why it exists**: the App Router does not give server code the current path in all cases.
- **Parent**: `webui/src`. Next.js runs it on requests.
- **Key dependents**: `features/identity/lib/auth-guard.ts` reads the header when it redirects to sign-in.
- **Critical files**: `proxy.ts`. Its matcher skips `/api`, `/_next`, `favicon.ico`, paths with a dot, and Server Action requests.

#### `src/instrumentation.ts`

- **Purpose**: `register()` runs once when the Node.js server starts. In production it refuses to start unless `JWT_SECRET` is set to a real value. It then calls `ensureBootstrapAdmin()`.
- **Why it exists**: so a missing secret fails at startup with a clear message, not as silent sign-out later.
- **Parent**: `webui/src`. Next.js calls it.
- **Key dependents**: `features/auth/lib/bootstrap-admin.ts`.
- **Critical files**: `instrumentation.ts`, `features/auth/lib/bootstrap-admin.ts`.

#### `src/page_layout.md`

- **Purpose**: the written layout rules for pages: a header, a sidebar and a main area; a two-column form and preview layout; and the rule to render Markdown with the shared `MarkdownContent` component.
- **Why it exists**: to keep pages consistent. It is a guideline, not code.
- **Parent**: `webui/src`.
- **Key dependents**: people and agents who build pages.
- **Critical files**: `page_layout.md`.

## 3. Architecture style and main runtime components

The app uses the Next.js App Router with React. Most of it is server-rendered, and interactive parts are client components.

- **Server components** (default). Pages and layouts read cookies, identity, stored data and settings, then pass plain data to client components as props. Example: `app/(authenticated)/layout.tsx` and `app/(authenticated)/dashboard/page.tsx`. Pages that must not be cached set `export const dynamic = "force-dynamic"` (the dashboard page does this).
- **Client components** (`"use client"`). Forms, lists, timers, canvases and dialogs. Example: `features/notes/components/NotesApp.tsx`. About 865 files in `webui/src` carry the `"use client"` text (grep count).
- **Server actions** (`"use server"`). Named async exports in `features/<feature>/actions/*.ts` or `features/<feature>/actions.ts`. Client components import them and call them. Grep finds 192 files containing `"use server"`; some only mention it in comments. Each action checks identity itself and returns `{ ok, data }` or `{ ok: false, error }` (see `lib/action-result.ts`).
- **Route handlers** (`route.ts`). 13 under `app/api/` and one under `app/(authenticated)/general/rss/read/`. They serve agent builder chat and previews, chat-room turns, speech, live transcription, note assets and the reader (documents, questions, export, files). Examples: `app/api/voice/speak/route.ts`, `app/api/reader/documents/[id]/ask/route.ts`.
- **Layouts** (`layout.tsx`). Nested layouts per area, for example `app/(authenticated)/personal/layout.tsx`. The authenticated layout is the main guard (section 4).
- **Loading, error and not-found files**. `loading.tsx` files show while a route loads; `error.tsx` files catch errors in a region; `not-found.tsx` handles unknown paths under the group. Many areas add their own.
- **The proxy** (`proxy.ts`) runs before pages. It only copies the path into a header.
- **Instrumentation** (`instrumentation.ts`) runs once at start.
- **Providers**. The root layout wraps the app in `TooltipProvider` and `ThemeProvider`, and renders `Toaster`. The authenticated layout adds voice, page title, sidebar preference, active skill, skill focus and the session keeper.

Server-only code is marked with `import "server-only"`. Grep finds that text in about 230 `.ts` files. The AI runner, the identity guard and the model resolver all use it.

## 4. Request flow: one real path end to end

The path below follows a signed-in person opening the Notes page at `/personal/notes`, then saving a note. The page lives in the `(authenticated)` group.

1. **Request reaches the proxy.** `webui/src/proxy.ts` copies the path (`/personal/notes`) into the `x-pathname` header. It does not decide whether the person may see the page.
2. **Root layout renders.** `webui/src/app/layout.tsx` sets the HTML language, the two fonts, `ThemeProvider` (theme `system`), `Toaster` and `TooltipProvider`.
3. **Authenticated layout runs on the server.** `webui/src/app/(authenticated)/layout.tsx` reads cookies and then, in parallel:
   - `requireAccountReady()` from `webui/src/features/identity/lib/auth-guard.ts`, which calls `validateIdentity()`;
   - `getVoiceStatus()`;
   - `validateIdentity()` again (the result is cached for the request).
   
   `validateIdentity()` calls `getSession()`, which reads the `auth_token` cookie through `getTokenFromCookie()` in `webui/src/features/auth/lib/jwt.ts`. It then calls `resolveLocalSession()`, which loads the stored account with `findUserByUsername()` from `webui/src/features/auth/lib/user-store.ts`. If the session is not good, the guard redirects to `/login`. If the account must change its password, the guard redirects to `/settings/account?required=password`.
4. **The layout reads per-person settings.** In the same layout it reads the quest settings, the skill focus cookie and the active master subject (`getMasterSubjectScope` from `webui/src/features/master-subject/lib/context.ts`). It then renders the navbar (`features/navigation/components/Navbar.tsx`), the global alerts and the `<main id="main-content">` region.
5. **Template re-checks.** `webui/src/app/(authenticated)/template.tsx` re-runs the account check on each navigation between authenticated pages, because layouts do not re-render on client navigation inside the group. (Its header comment says so; the body was not read in full.)
6. **Page renders on the server.** `webui/src/app/(authenticated)/personal/notes/page.tsx`:
   - calls `validateIdentity()` and takes `username`;
   - runs `importBrainDump(username, await currentNotesRoot())` inside a try block, so old Brain Dump notes are copied in before the list loads;
   - renders the heading "Notes", the sentence "Write it down now, find it again later. Private to your account, and shared across all your skills.", and `<NotesApp owner={username} />`.
7. **Client component takes over.** `webui/src/features/notes/components/NotesApp.tsx` is a client component (`"use client"`). It imports actions such as `listNotesAction`, `readNoteAction` and `saveNoteAction` from `webui/src/features/notes/actions/notes.ts`.
8. **Server action saves.** When the person saves, `saveNoteAction(input)` in `webui/src/features/notes/actions/notes.ts`:
   - checks the input with a zod schema (`SaveInputSchema.safeParse`);
   - if the check fails, returns `{ ok: false, error: "Invalid save request." }`;
   - otherwise calls `run()`, which calls `currentNotesRoot()` in `webui/src/features/notes/lib/notes-root.ts`. That function calls `validateIdentity()` and returns a folder for that person only;
   - calls `saveNote()` from `webui/src/features/notes/lib/store.ts` and returns the result to the client.
9. **Failure path.** The client shows the `error` text inline. Unexpected errors are logged on the server and returned as a generic result.

This is the pattern most features follow: page (server) reads identity and initial data, client component renders and calls actions, actions re-check identity and scope before they touch storage.

## 5. Authentication and identity

**Sign-in.**

- `webui/src/app/login/page.tsx` is the sign-in page. Its form is in `webui/src/features/auth/components/login-form.tsx`.
- `webui/src/features/auth/actions/login.ts` is a server action with `'use server'`. It compares the password with bcrypt (it compares against a dummy hash when the user does not exist, so both cases take similar time), applies rate limits from `features/auth/lib/throttle.ts`, and records an audit entry with `features/auth/lib/audit.ts`.
- On success it calls `setSessionCookie()` in `webui/src/features/auth/lib/jwt.ts`. The cookie is named `auth_token` (name only). Its access window is 15 minutes (`ACCESS_TOKEN_SECONDS`) and its session limit is 7 days (`SESSION_MAX_SECONDS`).
- Sign-out is `webui/src/features/auth/actions/logout.ts`, which clears the cookie with `clearTokenCookie()`.
- Registration is `app/register/page.tsx` with `features/auth/actions/register.ts`, and uses a captcha (`features/auth/lib/captcha.ts`).
- The session is not only a signed token. On each request `resolveLocalSession()` checks the stored account: it must exist and be active, the session version must match, the session must not be in the account's revoked list, and the 7-day limit must not be passed. So deactivation, deletion, role changes and "sign out everywhere" apply on the next request.

**Identity guard.**

- `validateIdentity()` in `webui/src/features/identity/lib/auth-guard.ts` returns the signed-in person (`username`, `email`, `groups` (roles), `mustChangePassword`). If there is no good session, it redirects to `/login`, adds `reason=expired` when a cookie existed, and adds `next` with the path from the `x-pathname` header (unless the path is `/dashboard`).
- The guard is a function, not a wrapper. Each server page and server action calls it at the start.
- `getSession()` is the non-redirecting version. It returns `null` instead.
- `requireAccountReady()` sends an account with `mustChangePassword` to `/settings/account`.
- `requireAdminPage()` checks `hasAdminRole(identity.groups)` (in `features/auth/lib/policy.ts`) and otherwise redirects to `/dashboard?denied=admin`. `hasAdminRole` looks for the role `admin`, ignoring case.

**Owner scoping.**

- The owner of every record is the `username` returned by `validateIdentity()`. Server actions do not accept a username from the client. Feature tests check this rule; for example `features/body/actions.test.ts`, `features/career/actions.test.ts` and `features/money/actions.test.ts` say so in their comments.
- Records that belong to a master subject carry a subject id. `inMasterSubjectScope()` in `webui/src/features/master-subject/lib/scope.ts` decides whether a record is in the active subject's scope. Older records without an id are read through a legacy id.

**Bootstrap admin.** On start, if no account exists (for example `users.json` is missing), `ensureBootstrapAdmin()` creates the first admin from the environment variable names `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_PASSWORD_HASH_BASE64` or `INITIAL_ADMIN_PASSWORD`, and `INITIAL_ADMIN_EMAIL`. It does nothing when those are not set.

**Admin area.** Pages under `app/(authenticated)/admin/` (`pages`, `users`, `settings`, `billing`, and a layout) call `requireAdminPage()`.

## 6. Data storage

**Data folder.**

- `webui/src/lib/data-dir.ts` is the one place that decides where files live. `dataDir()` reads `DATA_DIR`; if it is unset the folder is `data`. Relative paths are resolved against the current working directory of the Node process. (The file's comment says "the webui project root"; the code uses `process.cwd()`. See open questions.)
- `dataPath(...)` builds a path inside that folder. `dataLocationFromEnv(envVar, ...)` uses a feature's own variable when it is set, otherwise a path under the data folder. Examples of feature variables: `USER_DATA_DIR` (used by `features/user-data/lib/user-data-store.ts`, which falls back to `user-data` under the data folder), and `USERS_JSON_PATH` (named in the comments of `lib/data-dir.ts` and `features/auth/lib/user-store.ts`).
- The app data folder is local and holds real user data. It is not part of the documentation and is not read when writing docs.

**JSON store pattern.**

- The standard pattern is in `webui/src/features/user-data/lib/json-file.ts`:
  - `withFileLock(file, fn)` runs `fn` while holding a lock for that file. The lock is per file, so other files are not blocked. It times out after 10 seconds (`LOCK_TIMEOUT_MS`) and treats a lock older than 30 seconds as stale (`LOCK_STALE_MS`).
  - `writeJsonAtomic(file, value)` writes to a unique temporary file, flushes it to disk, then renames it over the real file. It does not lock by itself.
  - `readJsonFileStrict(file, fallback)` reads a file and uses the fallback when it is missing; it throws `JsonFileCorruptError` on a damaged file.
- Every read-modify-write should run inside `withFileLock` and end with `writeJsonAtomic`. The roadmap store (`webui/src/features/learning/roadmap/lib/db.ts`) follows this pattern, as `AGENTS.md` says. About 17 files call `withFileLock`; older stores may not (see open questions).
- The stored page list is different. `webui/src/lib/db/pages-db.ts` reads and writes `db.json` in the data folder with `fs` directly. It is the only file in `lib/db/`.
- Notes have their own store in `webui/src/features/notes/lib/store.ts`, with folders per person under `currentNotesRoot()`.

**MongoDB option.**

- The user accounts store can use MongoDB. `webui/src/features/auth/lib/user-store.ts` chooses the backend from `USER_DB_TYPE`: the value `mongo` selects MongoDB, and any other value (or none) selects JSON.
- The MongoDB backend is `webui/src/features/auth/lib/mongo-db.ts`. It needs `MONGODB_URI` and uses `MONGODB_DB_NAME`.
- The JSON backend is `webui/src/features/auth/lib/json-db.ts`.
- Agent trace storage is separate. `AGENT_TRACE_DB_NAME` and `OTEL_EXPORTER_OTLP_ENDPOINT` are used by `webui/src/features/agent-builder/lib/tracing.ts` (section 8).

**What is stored per person.** Accounts (users), per-person JSON stores (under `USER_DATA_DIR` or `DATA_DIR/user-data`), notes (per-person folders), AI model profiles (encrypted, section 7), the stored page list, the audit log, and feature stores such as roadmaps. Each is keyed by the owner `username`.

## 7. AI and external calls

**Model resolver.** `getLlmForCurrentUser()` in `webui/src/features/ai/lib/llm.ts` returns an OpenAI-compatible client and a model name for the signed-in person. It takes a tier: `light` (fast) or `complex` (most capable); calls that do not say a tier are `complex`. It chooses a profile in this order, as its header comment lists:

1. the profile the person picked for this tier on this page (a cookie, `ai_page`);
2. the person's default profile for the tier;
3. the person's first profile for the tier;
4. the default or first profile of the other tier;
5. the admin shared key, if one is set;
6. otherwise it throws `AiNotConfiguredError`, whose message says: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."

Profiles are stored per person. Their API keys are encrypted with AES-256-GCM using the key from the environment variable `AI_ENCRYPTION_KEY` (`webui/src/features/ai/lib/crypto.ts`). The function also limits calls per minute with `AI_CALLS_PER_MINUTE`.

**Structured-output runner.** `runStructured()` in `webui/src/features/ai/lib/structured.ts` is the shared runner. Its header describes the steps:

1. the feature's instructions plus a shared `OUTPUT_RULES` block form the system prompt;
2. the inputs are sent as labelled `## ` sections, in the order the feature lists them;
3. the model must answer by calling one forced tool, whose JSON schema comes from a zod schema;
4. reasoning fields must come before numeric fields (an order rule is checked on the raw arguments);
5. the arguments are validated with zod, and one retry sends the error back (default two attempts in total).

Callers never see raw model output; they get `{ ok, data }` or `{ ok: false, error }`. `features/learning/lib/structured.ts` wraps this for learning features and adds the person's master subject as background context. Other areas use the base runner. Grep finds `runStructured(` in about 100 files, including tests.

**Which features call the model.** Grep finds calls to `chat.completions.create` in these files (none is a client component): `features/ai/lib/structured.ts`, `features/practice/negotiation/lib/opponent.ts`, `features/practice/debate/lib/turn.ts`, `features/agent-builder/lib/summarise.ts`, `features/reader/lib/agent.ts`, `features/chat-rooms/lib/room-turn.ts`, and the route handler `app/api/reader/documents/[id]/ask/route.ts`. The features that use the resolver or runner are many (about 110 files reference `getLlmForCurrentUser`); the largest groups are learning, practice, linguistic and agent-builder.

**Other external calls.**

- Speech: `app/api/voice/speak/route.ts` and `app/api/voice/transcribe/route.ts` (feature `features/voice`).
- Live transcription: `app/api/live-transcription/segments/route.ts`.
- Web search: `features/utilities/web-search/lib/searxng.ts` reads `SEARXNG_API_URL` (it has a local default in code).
- Meaning-based ranking for the assistant: `features/assistant/lib/embeddings.ts` uses `ASSISTANT_EMBEDDING_MODEL` when it is set, and sends text to that model.
- Agent traces: `features/agent-builder/lib/tracing.ts` sends traces to the endpoint in `OTEL_EXPORTER_OTLP_ENDPOINT`.
- Sign-in: `lib/env.ts` lists `NEXT_PUBLIC_LOCAL_OIDC_URL`, `NEXT_PUBLIC_CLIENT_ID`, `NEXT_PUBLIC_APP_URL` and `AUTH_CLIENT_SECRET`, but no file imports it (see open questions).

**Personal data and AI.** Features that send a person's text to a model send it from the server. When that happens, the `eu-compliance-review` skill applies (see section 11 for the skill list).

## 8. Navigation

**The catalogue.** `webui/src/features/navigation/lib/app-categories.ts` is the source of the catalogue:

- `APP_GROUPS` lists the five groups shown to people: "Start here", "Learn", "Practise", "Check" and "Tools".
- `APP_CATEGORIES` is a list of categories, each with a title, a one-line `about` text and the apps in each group. An app is a plain address or an address with a title.
- `APP_PLACES` (used by other modules) records each app's category, group, sort order and any renamed title.
- `FOLDED_APPS` maps tabs and set-up screens of another app to that parent app. The catalogue offers only the parent; search still finds both.
- `MOVED_ADDRESSES` lists old addresses and their new ones. Its header says these are copied from the permanent redirects in `webui/next.config.ts`, and a test (`features/skill-workspace/lib/catalog-stale.test.ts` imports this list) checks the two match.
- `HIDDEN_APPS` lists overview and set-up pages that are not offered as apps (for example `/gym`, `/growth`, `/path`, `/start`, `/utilities`).

The catalogue, the "Add apps" window and the search read this file. Moving an app means editing this file.

**Where the catalogue is used.**

- `features/navigation/lib/category-nav.ts` places a page in its category's sidebar. Its header says the sidebar follows the catalogue category, not the folder the page sits in.
- `features/navigation/lib/nav-index.ts` is one index of destinations for search, the phone drawer, sub-app sidebars and breadcrumbs. Its header says it is client-safe.
- `features/menu-hubs/components/CategoryHub.tsx` and `features/dashboard/components/CategoryDashboard.tsx` show the categories.
- `features/skill-workspace/lib/catalog.ts` builds the By skill boards from the catalogue.
- `config/navigation-areas.ts` gives each area's sidebar (Learning, Practice, Linguistic, Tools, Utilities, Gym, Path and Admin).
- `features/navigation/lib/build-navigation-tree.ts` defines `buildNavigationTree()`, which turns a flat page list into a tree. Grep finds no importer (see open questions).
- `features/navigation/lib/pins.ts` and `features/navigation/lib/recent-routes.ts` keep pins and recent pages.

**Dashboard views.** `app/(authenticated)/dashboard/page.tsx` shows one of two dashboards:

- **Overview** (`features/dashboard/components/OverviewDashboard.tsx`): today's work, skills and apps. This is the default.
- **By skill** (`features/skill-workspace/components/SkillDashboard.tsx`): a board for each skill with only the apps and agents the person chose.

The choice comes from the `view` URL parameter first, then from the cookie `dashboard-view`, then defaults to Overview. The rule is in `features/dashboard/lib/view.ts` (`resolveView`). The page reads both on the server so it does not flicker.

**Hiding pages.**

- The admin can manage the stored page list at `/admin/pages` (page title "Page Manager"). The page text says: "Create, edit, and remove the pages listed in navigation and search." Removing a row removes it from navigation and search. The code is in `features/masteradmin/admin/actions/page-actions.ts` (`createPage`, `updatePage`, `deletePage`, `getPages`), with the list stored through `lib/db/pages-db.ts`. Only admins may open the page (`requireAdminPage()`).
- When the app starts, default pages not yet offered to the stored list are added. The "offered" record is a file named by the code in `page-actions.ts`.
- Overview and set-up pages are hidden in code with `HIDDEN_APPS`. An admin cannot change that list from the UI.
- The admin console (`features/admin-console`, pages `admin/settings` and `admin/billing`) shows status only: shared key, announcement, seats and model usage.

## 9. Cross-cutting concerns

**Validation.**

- Inputs to server actions and route handlers are checked with zod schemas. Example: `SaveInputSchema` in `features/notes/types.ts` (imported by `features/notes/actions/notes.ts`).
- `lib/validate.ts` exports `safeParse(schema, value, label)`, a helper that parses and labels the error.
- Forms use `lib/zod-resolver.ts` and the form component in `components/ui/form.tsx`.

**Errors.**

- `lib/action-result.ts` defines `ActionResult<T>` (`{ ok: true, data }` or `{ ok: false, error }`), `UserFacingError` (an error whose message is safe to show), `GENERIC_ACTION_ERROR` ("Something went wrong. Try again.") and `safeAction()`, which hides unexpected errors behind the generic message. `isNextControlFlow()` recognises the framework's redirect and not-found errors (by their `digest` prefix) so they reach Next.js instead of being shown as failures.
- Route-level fallbacks under `app/(authenticated)/`: `error.tsx` is a client component that logs "Authenticated layout error:" with `console.error` and shows a retry action; `not-found.tsx` renders `features/common/components/NotFoundPage.tsx`; `loading.tsx` files show a placeholder while a route loads. Many areas add their own `error.tsx` and `loading.tsx` (for example `personal/body/error.tsx` and `path/map/error.tsx`).
- There is no `app/error.tsx` or `app/not-found.tsx` at the root. The fallbacks sit under the `(authenticated)` group. Pages outside the group (sign-in and registration) do not have these files.

**Logging and telemetry.**

- `instrumentation.ts` checks the production secret at start.
- `features/auth/lib/audit.ts` (`recordAudit`) records sign-in and admin events.
- `features/agent-builder/lib/tracing.ts` sends agent traces to the endpoint in `OTEL_EXPORTER_OTLP_ENDPOINT`.
- Other code logs to the console with `console.error` (for example the Brain Dump import in `personal/notes/page.tsx`).

**Theming.**

- `app/layout.tsx` renders `ThemeProvider` from `components/providers/ThemeProvider.tsx` with `attribute="class"`, `defaultTheme="system"` and `enableSystem`. The root layout uses two Google fonts, Geist (`--font-sans`) and JetBrains Mono (`--font-mono`).
- `app/globals.css` holds the theme tokens. The authenticated layout adds a `data-quest-ui` attribute so that the theme also styles popups when the Quest look is on.
- The root layout includes a skip link to `#main-content`, with the text "Skip to content" (in `app/(authenticated)/layout.tsx`).

## 10. Route map summary

The full list of pages is in `docs/APP_LISTER.md`. Counts here are from the file tree.

- **261** `page.tsx` files under `webui/src/app`.
  - Route group `(authenticated)`: the large majority. It holds every area, the dashboard, settings, admin and agent builder pages.
  - Route group `(authenticated)` also contains the catch-all `[...catchAll]`, which calls `notFound()`.
  - Outside groups: `app/page.tsx` (root), `app/login/page.tsx` and `app/register/page.tsx`.
- **14** `route.ts` files.
  - 13 under `app/api/`: agent builder (chat, mcp-tools, preview), chat rooms (turn), live transcription (segments), notes (asset), reader (documents, ask, export, file, and the PDF.js path), voice (speak, transcribe).
  - 1 under `app/(authenticated)/general/rss/read/`.
- **Redirects** from old addresses are permanent redirects in `webui/next.config.ts`. `docs/APP_LISTER.md` counts 43 old addresses with a redirect page.
- The catalogue (`docs/APP_CATALOGUE.md`) counts 136 apps, 177 sub-apps, tabs and modes, and 30 agents.

## 11. Design intent and guardrails

These rules are taken from `webui/AGENTS.md`, `webui/src/page_layout.md` and the file headers. The list is a summary; read `AGENTS.md` before a change.

- **Desktop first, then phone.** Lay out for 1366 by 768 and 1920 wide, then adapt down to phone widths.
- **Touch targets** at least 44 px on phones, with one primary action per view.
- **Every state shown**: empty (with a real example), loading (name the step, keep the input visible), error (plain message, input kept) and success (next actions).
- **Progressive disclosure**: collapse long secondary content; use native `<details>` for expandable parts.
- **Theme tokens only** in new code (for example `bg-card`, `text-muted-foreground`, `border-border`, `ring-ring`). `AGENTS.md` says some older code has hard-coded colours; do not copy or clean them up unasked.
- **Destructive actions** need a confirm that names the object, or an undo. `AGENTS.md` names the two-tap pattern in `DraftStatus` (`features/learning/explainer/components/DraftStatus`) as the house style.
- **AI features**: label output as AI-generated, say what data goes to the model, and let the person regenerate or correct it.
- **Accessibility**: every control reachable by keyboard with a visible focus ring; icon-only buttons have `aria-label`; errors use `role="alert"`; progress uses `role="status"`; respect `prefers-reduced-motion`.
- **React lint rules**: do not call `setState` synchronously inside an effect (use `startTransition` for async work); do not call `Date.now()` during render (read the clock in a server action or server page and pass it down as a prop, `asOf`); a `"use server"` file exports only async functions (types are fine).
- **AI calls stay on the server**: import `"server-only"`, use `runStructured` with a zod schema, and take the owner from `validateIdentity()`. `AGENTS.md` also describes chat-style replies calling the model from the browser through `getLlmForCurrentUser`; this was not found (see open questions).
- **Verification**: the default check after a change is `npx tsc --noEmit -p .` from `webui/`. Do not run `next build` or the dev server unless asked. Run lint only on changed files and only when asked.
- **Git**: do not delete, restore or rewrite tracked files unless asked.
- **Exceptions** are marked in file headers as "Adopted design (design-lab, ...)". Examples: `features/money/components/Calculators.tsx`, `features/career/components/CvBuilder.tsx`, `features/people/components/HardTalk.tsx`, `features/skills-page/components/skills-page.tsx`. Those headers say where they differ from the rules, on purpose.

**Dependency direction (confirmed from imports).**

- `features/` never imports from `app/` (grep finds no match).
- Pages in `app/` import from `features/` and `components/` (this is the normal direction).
- `features/` imports shared code from `components/`, `lib/` and `config/`.
- Features import each other by deep path, for example `@/features/ai/lib`, `@/features/identity/lib` and `@/features/master-subject/lib`. Grep finds about 450 references to `@/features/learning/explainer`. No rule stops this.
- Exceptions to "shared code does not depend on features":
  - `components/ui/markdown-content.tsx` imports `ListenButton` from `features/voice`;
  - `components/layout/area-shell.tsx` and `components/layout/subapp-sidebar.tsx` import from `features/navigation`, `features/master-subject` and `features/skill-workspace`;
  - `lib/random-choice.ts` imports a type from `features/learning/explainer`;
  - `lib/db/pages-db.ts` imports the `Page` type from `features/pages`.
- `config/navigation-areas.ts` imports the sidebar lists from several features.

## 12. Developer modification guide

Each task lists the main files to touch and what else changes. These files exist; the steps are taken from them.

**Add an app (a new page in an existing area).**

- Files: a `page.tsx` under the right folder in `webui/src/app/(authenticated)/`, with the page logic in `webui/src/features/<feature>/`.
- Navigation: add the address to the right category in `features/navigation/lib/app-categories.ts`, and to the area sidebar in `config/navigation-areas.ts` if the area has one.
- Side effects: the catalogue and search pick it up; `docs/APP_CATALOGUE.md` and `docs/APP_LISTER.md` are generated and should be regenerated by the project's process (the script that generates them was not found).
- Identity: call `validateIdentity()` in the server page and in every server action.

**Add a sub-app (a new top-level area with its own sidebar).**

- Command: `npm run new:subapp -- <slug> ["Title"] [--admin]`, which runs `webui/scripts/create-subapp.mjs`. The script refuses reserved names (`api`, `login`, `dashboard`, `example`, `app`, `lib`, `features`, `components`) and existing folders.
- What it creates: `src/app/(authenticated)/<slug>/layout.tsx`, `page.tsx` and `settings/page.tsx`; `src/features/<slug>/components/<Pascal>Sidebar.tsx` and `<slug>-layout-client.tsx`.
- What it changes: adds an entry to `src/lib/apps.ts` before the marker comment `// @subapps-registry-end`. Keep that marker.
- The script's own message says: edit the page files, change the icon and description in `src/lib/apps.ts`, then run `npm run dev`.

**Add a field to a stored record.**

- Files: the record's type and zod schema (in the feature's `types`), the read and write code in the feature's `lib/` store (use `readJsonFileStrict`, `withFileLock` and `writeJsonAtomic` from `features/user-data/lib/json-file.ts`), the server action that saves it, and the component that shows it.
- Side effects: existing files will not have the field. Give it a default when reading. Check owner scoping in the action (`validateIdentity()`, and `inMasterSubjectScope` if the record is per subject). Add a `node:test` file next to pure logic.
- For accounts: `features/identity/types` and `features/auth/lib/user-store.ts` (with both JSON and MongoDB backends).

**Add an AI tool.**

- Files: a server action in `features/<feature>/actions/` with `"use server"` and `import "server-only"`; a zod schema for the output; the instructions for the model; a call to `getLlmForCurrentUser({ tier })` and then `runStructured({...})` (or the learning wrapper in `features/learning/lib/structured.ts`).
- Follow `llm-form-structured-output` and put reasoning fields before numeric fields.
- Side effects: label output as AI in the UI, say what data is sent, and let the person regenerate. If personal text is sent, the `eu-compliance-review` skill applies.
- For agents, `features/agent-builder` is the place (the `mastra-agents` skill applies there, per `AGENTS.md`).

**Change navigation placement (move, rename or regroup an app).**

- Files: `features/navigation/lib/app-categories.ts` (category, group, title, sort order), `config/navigation-areas.ts` (area sidebar), and `webui/next.config.ts` (permanent redirect from the old address).
- Side effects: add the old to new pair to `MOVED_ADDRESSES` in `app-categories.ts`, so a stored page row for the old address is hidden. The staleness test checks this list against `next.config.ts`.
- Saved boards and links keep working only if the redirect exists.

**Hide an overview or set-up page from the catalogue.** Add it to `HIDDEN_APPS` in `features/navigation/lib/app-categories.ts`. For a page an admin manages, use the Page Manager at `/admin/pages`.

**Add a page to the dashboard defaults.** Add it to `webui/src/features/pages/data/pages.ts` (the default list). Existing installs get new defaults once, because the "offered" record tracks what was already added.

## 13. Contracts and boundary rules

**Public interfaces.**

- **URLs**: every `page.tsx` path (section 10). Old addresses are kept by redirects in `next.config.ts`. Changing a URL needs a redirect.
- **Route handlers**: the 14 `route.ts` files. Other clients may call them, so their request and response shapes are contracts (see the `api-design` skill).
- **Server actions**: every exported async function in a `"use server"` file. They are callable from the browser by name, so each one must check identity and validate input itself.
- **Cookies** read by the server: `auth_token` (sign-in), `sidebar_state`, the skill focus cookie (`SKILL_FOCUS_COOKIE`), `dashboard-view`, `ai_page`, `captcha_code` and the device-day cookie. Renaming one signs people out or resets a choice.
- **The path header** `x-pathname` (from `lib/request-path.ts`) is read by the auth guard.

**Rules for what may be imported.**

- A `"use client"` file must not import server-only code. `config/navigation-areas.ts` and the navigation index say they are client-safe. Files marked `server-only` must not be imported by client components.
- Pure logic (no server imports) is kept in `lib/` files next to the feature and tested with `node:test`.
- Server code reads identity only through `validateIdentity()`, `requireAccountReady()` or `requireAdminPage()` from `features/identity/lib/auth-guard.ts`.
- Other features should import through the public entry point a feature offers (for example `features/voice/index.ts`, which says to import from `@/features/voice` in client components). In practice many features import deep paths, so this is a convention, not a rule enforced by the tooling.
- Do not import from `app/` into `features/`.

## 14. Running and testing

**Commands in `webui/package.json`** (the `scripts` section):

- `npm run dev`: runs `next dev -H 0.0.0.0 -p 8010`. This is the development server on port 8010.
- `npm run build`: runs `next build`. Do not run unless asked (`AGENTS.md`).
- `npm run start`: runs `next start`.
- `npm run lint`: runs `eslint`. Run it only on changed files, and only when asked (`AGENTS.md`).
- `npm run hash-password`: runs `scripts/hash-password.mjs`, which prints a bcrypt hash for a user's password entry (usage in its header: `npm run hash-password -- "your-password"`).
- `npm run new:subapp`: runs `scripts/create-subapp.mjs` (section 12).

**Checks from `webui/AGENTS.md`:**

- Type check, the default check after a change: `npx tsc --noEmit -p .` from `webui/`.
- There is no `test` script in `package.json`. Pure logic has `*.test.ts` or `*.test.tsx` files beside it. Grep finds about 744 such files. Run one from `webui/` with `node -e "require('jiti')(process.cwd())('./src/path/to/file.test.ts')"`.

**Environment variable names** (names only; values are not recorded here). The variables read by code include: `DATA_DIR`, `USER_DATA_DIR`, `USERS_JSON_PATH` (named in comments), `USER_DB_TYPE`, `MONGODB_URI`, `MONGODB_DB_NAME`, `AGENT_TRACE_DB_NAME`, `JWT_SECRET`, `BCRYPT_ROUNDS`, `TRUST_PROXY`, `AI_ENCRYPTION_KEY`, `AI_CALLS_PER_MINUTE`, `ASSISTANT_EMBEDDING_MODEL`, `SEARXNG_API_URL`, `OTEL_EXPORTER_OTLP_ENDPOINT`, `READER_MAX_MB`, `TESTERS_FILE`, `SHARE_PORT`, `APP_PORT`, `NODE_ENV`, `NEXT_RUNTIME`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_LOCAL_OIDC_URL`, `NEXT_PUBLIC_CLIENT_ID`, `AUTH_CLIENT_SECRET`, `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, `INITIAL_ADMIN_PASSWORD_HASH_BASE64`. Environment values belong in the environment file the project keeps for them, not in docs.

## 15. Documentation map

- `docs/APP_CATALOGUE.md`: the catalogue: categories, apps, sub-apps and agents, with one-line purposes. Generated from the code (its header says so).
- `docs/APP_LISTER.md`: every page under `webui/src/app/(authenticated)`, with where a person finds it and the old addresses.
- `docs/flows/README.md` and the per-app folders `docs/flows/<category>/<app>/` (six files each: README, architecture, flow, design, data, requirements): one flow set per app, plus shared docs under `docs/flows/shared/` and `docs/flows/agents/`.
- `webui/dependency.md` and `webui/setup.md`: app-level documents for what the app needs and how to run it.
- `docs/SKILL_WORKING_STANDARD.md`: how the skill documents are written.
- `.opencode/skills/` (repository root): the skill folders that `AGENTS.md` names, such as `llm-form-structured-output`, `security-code-review`, `eu-compliance-review` and `codebase-documentation`.
- `webui/AGENTS.md`: rules for changing the UI (section 11).
- `webui/AUTH_ADMIN.md`: admin and sign-in notes.
- `webui/design.md` and `DESIGN_STANDARD.md` (repository root): design notes.
- `webui/src/page_layout.md`: layout rules for pages.
- `webui/src/features/ai/README.md`: notes for the AI feature folder.
- `README.md` (repository root): a one-line project description.

## 16. Open questions

1. **Purpose statement.** `README.md` says "The Platform to make you Grow in life". `APP_NAME` and `APP_TAGLINE` in `webui/src/lib/site.ts` say the app is for "Build and ship internal AI tools faster". The catalogue describes learning and life tools. Which statement should the docs use?
2. **`AGENTS.md` and client-side model calls.** `AGENTS.md` says chat-style replies call `chat.completions.create` in the browser through `getLlmForCurrentUser`. Grep found the resolver used only in `features/utilities/vision-converter/components/pages/VisionConverterPage.tsx`, and only in a comment there. Every `chat.completions.create` call found is in a server file. Confirm whether any client call remains.
3. **`lib/env.ts` has no importers.** It validates four variables with zod and throws if they are invalid. Grep found no file that imports it. Confirm whether it is dead code, or whether a file imports it under another path.
4. **`buildNavigationTree()` has no importer.** It is defined in `features/navigation/lib/build-navigation-tree.ts`; grep finds no other reference. Confirm whether it is dead code.
5. **Data folder base.** `lib/data-dir.ts` says relative paths resolve against "the webui project root". The code uses `process.cwd()`. These match only when the server runs from `webui/`. Confirm how the Docker and Kubernetes setups start the process.
6. **Stores without locks.** `AGENTS.md` says not every older store uses `withFileLock`. This was not checked file by file. About 17 files reference `withFileLock`; the list of stores that do not use it was not built.
7. **Dashboard and AI profile cookies.** The `ai_page` cookie and the `sidebar_state` cookie are read in the code. Their lifetime and where they are written were not traced.
8. **Route handler count.** The brief gives about 14 `route.ts` files under `src/app/api`. The count under `app/api/` is 13; there is one more under `app/(authenticated)/general/rss/read/`. Both are listed above.
9. **Error and not-found files.** The brief asked about `app/error.tsx` and `app/not-found.tsx`. They do not exist; the fallbacks are under `app/(authenticated)/`.
10. **Proxy.** The brief describes `proxy.ts` as part of authentication. Its own header says it does not authorise anything; the checks are in the identity guard. This document follows the code.
11. **Build and run were not performed.** The type check, the tests and the running app were not run for this document. Everything here comes from reading the code and running `grep` and `find`.
12. **Layout at phone widths** and the behaviour of the dashboard views were not run in a browser.
13. **Feature one-liners.** The purposes in section 2.1 come from file headers and folder names. Some of the large folders (`gym`, `learning`, `practice`, `tools`, `utilities`) were checked by their top-level names only.
14. **Sub-app generator flag.** `create-subapp.mjs` accepts `--admin`. The code path for that flag was not traced.
15. **Catalogue generator.** `docs/APP_CATALOGUE.md` and `docs/APP_LISTER.md` say they are generated from the code. The script that generates them was not found in `webui/scripts` or at the repository root.

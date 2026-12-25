# Growth

A Next.js starter for internal AI tools. It ships with the same look, layout, and sidebar pattern as AI Studio, so every new subapp matches the platform.

## What's included

- **Next.js 16 + React 19 + Tailwind CSS 4** with the AI Studio theme (light/dark, gradient navbar)
- **shadcn/ui components** (`src/components/ui`), including the full sidebar system
- **Login** with JWT cookies, a split auth page, and a user menu
- **Dashboard hub** that lists every subapp from one registry file
- **Example subapp** (`/example`) with a sidebar, page header, cards, a table, and a nested settings page
- **Subapp generator** (`npm run new:subapp`) that scaffolds new apps in the same structure

## Quick start

Requires Node.js 20.9 or newer.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 and sign in with a user from your configured user store (see [Authentication](#authentication)).

## Project structure

```
src/
├── app/
│   ├── layout.tsx                    # Root layout: fonts, theme, toasts
│   ├── globals.css                   # Theme tokens (colors, radius, shadows)
│   ├── login/page.tsx                # Public login page
│   └── (authenticated)/              # Everything here requires sign-in
│       ├── layout.tsx                # Auth guard + global Navbar
│       ├── dashboard/page.tsx        # App hub (reads src/lib/apps.ts)
│       └── example/                  # Reference subapp
│           ├── layout.tsx            # Server layout (mounts client shell)
│           ├── page.tsx
│           └── settings/page.tsx
├── features/                         # Feature-specific code, one folder per subapp
│   ├── auth/                         # Login, logout, JWT, password hashing, users
│   ├── identity/                     # Auth guard, identity types, user menu
│   ├── navigation/                   # Navbar, theme toggle
│   ├── common/components/            # Shared page header
│   └── example/components/           # Example sidebar + client layout
├── components/
│   ├── ui/                           # shadcn/ui primitives (do not put feature code here)
│   └── providers/                    # Theme provider
└── lib/
    ├── apps.ts                       # Dashboard registry of subapps
    ├── site.ts                       # App name and tagline
    └── utils.ts                      # cn() helper
scripts/
├── create-subapp.mjs                 # Subapp generator
└── hash-password.mjs                 # Password hash helper
```

## Creating a new subapp

Use the generator. It creates every file and adds the app to the dashboard:

```bash
npm run new:subapp -- inventory "Inventory Manager"
```

Options:

- `<slug>`: URL path and folder name. Lowercase letters, digits, and hyphens.
- `"Title"`: display name (optional, derived from the slug).
- `--admin`: hide the app from users who are not in the `admin` role.

This creates:

```
src/app/(authenticated)/inventory/
├── layout.tsx                        # Server layout
├── page.tsx                          # Overview page
└── settings/page.tsx                 # Settings page
src/features/inventory/components/
├── InventorySidebar.tsx              # Sidebar nav (edit navItems here)
└── inventory-layout-client.tsx       # Client layout with navbar offset
```

It also adds an entry to `src/lib/apps.ts`. Change its `icon`, `description`, and `category` as needed.

### Adding a page to an existing subapp

1. Create `src/app/(authenticated)/<slug>/<page>/page.tsx`.
2. Add `{ title, url, icon }` to `navItems` in `src/features/<slug>/components/<Name>Sidebar.tsx`.

### Subapp rules (keep the look consistent)

1. **Sidebar pattern.** Each subapp has a `layout.tsx` (server), a `<name>-layout-client.tsx` (client, scoped CSS offsets the sidebar below the 4rem navbar), and a `<Name>Sidebar.tsx`. Pages use `PageHeader` from `@/features/common/components/page-header`.
2. **Auth lives in the parent layout.** Do not repeat auth checks in every page. Call `validateIdentity()` only when you need the user (for example, for role checks).
3. **Feature folders.** Put subapp code in `src/features/<slug>/`. Keep `src/components/ui/` for generic primitives only.
4. **Server actions for mutations.** Put them in `src/features/<slug>/actions/` with `'use server'`.
5. **Loading states.** Every async button shows a spinner (`useTransition` + `Loader2`), as in the login form.
6. **Env vars.** Read backend URLs from `.env.local` as `NEXT_PUBLIC_<NAME>_API_URL` (or without `NEXT_PUBLIC_` for server-only values).

## Authentication

Users are read from the same store as Agents_builder, chosen by `USER_DB_TYPE` in `.env.local`:

- `json` (default): users in the file at `USERS_JSON_PATH` (`./data/users.json`).
- `mongo`: users in the `users` collection of `MONGODB_DB_NAME` (default `ai_studio`) at `MONGODB_URI`.

Each user is a record with `username`, `email`, `passwordHash` (bcrypt), `roles`, `active`, and `createdAt`. The store code is in `src/features/auth/lib/` (`user-store.ts`, `json-db.ts`, `mongo-db.ts`).

Create a password hash:

```bash
npm run hash-password -- "your-new-password"
```

Store the output as the user's `passwordHash`. Put the output in quotes when it's in `.env` files.

Set a strong `JWT_SECRET` (`openssl rand -hex 32`). In production the server refuses to start without it (unless `SSO_HEADER_AUTH=true`).

Sessions: the token lasts 15 minutes and refreshes every 10 minutes while a tab is open. The session ends 7 days after sign-in. Logout signs out only that browser. Passwords set by an admin must be changed at first sign-in. See `AUTH_ADMIN.md`.

Set `TRUST_PROXY=true` only behind a proxy that overwrites `X-Forwarded-For`. It turns on per-IP sign-in and registration limits.

### SSO behind a reverse proxy

Set `SSO_HEADER_AUTH=true` only when the app is served behind a proxy that sets identity headers (Authentik, oauth2-proxy, etc.) and strips them from client requests. Otherwise anyone can forge the header. See the commented options in `.env.example`.

## Making it yours

- **Name and tagline:** `src/lib/site.ts`
- **Colors and radius:** `src/app/globals.css` (`:root` and `.dark` blocks)
- **Navbar gradient:** search for `#5F1EBE` in `src/features/navigation/components/Navbar.tsx` and `src/features/auth/components/auth-layout.tsx`
- **Remove the example:** delete `src/app/(authenticated)/example/`, `src/features/example/`, and its entry in `src/lib/apps.ts`

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build on port 3000 |
| `npm run lint` | ESLint |
| `npm run hash-password -- "<pw>"` | Print a password hash for `ADMIN_PASSWORD_HASH` |
| `npm run new:subapp -- <slug> ["Title"]` | Scaffold a new subapp |

## Sharing this template

Send the folder without `node_modules`, `.next`, or `.env.local`. Recipients should run `cp .env.example .env.local` and `npm install`. Change the default `admin` password first.

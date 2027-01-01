# System pages
Status: stays as is
Address: `/login`, `/register`, `/start`, `/admin`, `/`
## Purpose
Get in, set a goal, and let admins run the workspace.
## What is inside
- `/`: signed-in people go to `/dashboard`, others to sign in.
- `/login`: password sign-in. Signed-in people go straight to where they were going.
- `/register`: create an account. An admin must activate it.
- `/start`: one short goal form (goal, minutes per day, kind of field). Saving sets or updates the skill, the path and the Mind Gym minutes.
- `/admin`: redirects to `/admin/users`; admins only.
  - `/admin/users`: approve accounts, set roles, audit log.
  - `/admin/pages`: pages listed in navigation and search.
  - `/admin/settings`: dashboard announcement and shared AI key.
  - `/admin/billing`: says no payment provider is connected, with seats and model usage.

Unknown addresses show "not found". `/settings` has its own file, `settings.md`.
## Design
Current layouts. Sign-in and sign-up use the auth layout, `/start` one narrow column, admin its sidebar.
```
┌ Sign in ─────┐   ┌ Start here ─────────┐
│ name         │   │ What to become?     │
│ password     │   │ minutes │ field     │
│ [ Sign in ]  │   │ [ Save ] Skip       │
└──────────────┘   └─────────────────────┘
```
No shared game block, XP or rank. One main button per form.
- Empty: forms start blank; `/start` shows the saved goal if there is one.
- Loading: buttons show the work and typed values stay.
- Error: said in the form; values stay. `/login` shows a wait time when limited. `/start`: "Your answers are still here."
- Done: sign-in returns to the asked page; `/start` says "Your goal is saved" and links to today's training.
## Flow
Register, wait for approval, sign in, land on Today. Set a goal at `/start` or skip. Admins approve accounts from `/admin/users`.
## Connections
- Comes from: any protected page sends signed-out people to `/login` with the address to return to. The dashboard and My Path menu link to `/start`.
- Goes to: `/` and `/register` to `/dashboard` (`quest-board.md`). `/start` to `/path` or `/dashboard`. If G04 is approved, the goal form opens from Goals (`goals.md`), which is reached at `/tasks/promise-land`.
- Reads: session, accounts, the shared goal, announcement, saved pages.
- Writes: accounts and roles, the goal (skill, path, minutes), announcement, page entries, audit records. No log key, proof or XP.
## Skill and modes
None. These are not training apps, and there is no time beat.
## Build
- S12: saved page entries that point to moved addresses still work.
- S09: the announcement stays visible on Today (`quest-board.md`).
- The `/start` setup link for the Skill Guide has no step yet; suggested S06A (suggested, not decided).
- Sign-in stays as it is (D7). Guide: `../changes/platform.md`.
## Done when
- A signed-out visit returns to the asked page after sign-in.
- A new account cannot sign in before approval.
- A non-admin cannot open any `/admin` page.
- Saving a goal keeps it after reload and loses no other saved data.
- Every saved page entry opens in one redirect after S12.
## Discussion points
- `/start` and the Skill Guide (`skills.md`): proposal is add a link in S06A. Other option: keep them separate.
- Goal form home if G04 is approved: proposal is keep `/start` and also open it from Goals. Other option: move it into Goals and redirect.
## Decisions

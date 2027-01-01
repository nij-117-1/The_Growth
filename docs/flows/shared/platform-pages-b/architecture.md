# Architecture: platform pages (part B)

This folder covers 24 signed-in pages plus a catch-all route. They are all inside the `(authenticated)` route group in `webui/src/app/`. The route group is a folder name that Next.js uses for layout only, so the real addresses have no `(authenticated)` in them.

For the whole app's structure, see [the architecture doc](../../../webui/architecture.md).

## The parts

- **Page files** (`page.tsx`, one per route). Each one is an async server component. None of the 24 source pages has a `"use client"` line. Each page checks who is signed in, reads the saved data it needs, and hands the result to one or more child components.
- **Route layouts.** The `(authenticated)` group has a shared sign-in layout, which was not read for this pass. `gym/layout.tsx` wraps every Mind Gym page in `AreaShell` (the shared page frame for an area) and adds touch-size rules for tablets and landscape phones. Those rules are described in `design.md`.
- **Shared guards and helpers.** `validateIdentity()` from `features/identity/lib/auth-guard.ts` returns the signed-in person. Most pages call it first and use the username to read their data.
- **Stores.** Data is read with `readUserData` and written with `updateUserData` from `features/user-data/lib/user-data-store.ts`. Each feature uses its own namespace (a named slot in the per-person data). See `data.md`.
- **Feature components.** Components such as `GoalSetup`, `TodayPick`, `GoalFinder`, `ConfirmButton`, `MasterSubjectPicker`, `TodaySession` (used by `/path`) and `MenuHub` do the display and the client-side state. Their code was not read line by line in this pass.
- **Hub builders.** Hub pages (`/general`, `/personal`, `/tools`, `/utilities`) build their lists from catalogue data or tool section data, then pass them to `CategoryHub` or `MenuHub`.
- **Title helper.** Many pages render `<SetPageTitle title="…" />` from `features/navigation/components/SetPageTitle`. Its job is to put the title into the app's top bar. Some pages pass an empty title and show their own `<h1>` instead.

## Server and browser split, and why it matters

- The page code runs on the server. It reads the data and decides which state to show (for example, the error state or the empty state), so the first HTML the browser gets already contains that state.
- Most pages set `export const dynamic = "force-dynamic"` so they are not cached between people. Exceptions found in the source are `example/page.tsx`, `example/settings/page.tsx`, `learn/page.tsx`, `learn/tools/page.tsx`, `gym/x/[id]/page.tsx`, `tools/page.tsx`, `utilities/page.tsx`, `practice/page.tsx`, and `learn/skill-architect/new/page.tsx`. These pages do not set `dynamic` in the file itself. Whether they are cached depends on their data calls, which is an open question.
- Browser-side work (typing, toggling, confirming) is done by the child components, which were not read here.
- Errors are caught on the server for most reads. Where a read fails, the page logs the failure with `console.error` and shows a fallback value. Pages that can show a full error state do so with `role="alert"`.

## Flow diagrams

Path for a typical data page (for example `/gym/progress`):

```text
Browser requests /gym/progress
  → Server page runs
    → validateIdentity() gets the signed-in username
    → readResults(username) reads the "gym.results" namespace
    → trends() turns the saved results into two 4-week periods per activity
  → Page renders the header, the trend list and the "Delete progress history" button
  → Browser: the button runs clearResultsAction (a server action) after a second tap
```

Path for an empty-state page (for example `/path` with no active path):

```text
Browser requests /path
  → Server page runs
    → validateIdentity()
    → readPaths(username) reads the "path.paths" namespace
    → activePath(doc) returns nothing
  → Page shows the "Start with your goal" card with a link to /start
```

Path for the goal setup (`/start`):

```text
Browser requests /start
  → Server page runs validateIdentity()
  → readSharedGoal(username) reads the shared goal (failure → failed = true, goal = null)
  → Page renders GoalSetup with the current goal
```

Path for the Learn entry point (`/learn`):

```text
Browser requests /learn
  → Server page runs validateIdentity()
  → getMasterSubjectsForUser(username) returns the subjects and the active id
  → Page shows the "Studying now" card or the three starting steps
  → RecentLearning (client child) and MasterSubjectPicker (client child) run in the browser
```

## Connections to other apps

- **Mind Gym** pages (`/gym`, `/gym/progress`, `/gym/work`, `/gym/x/[id]`) read results and attempts written by the Think, Maths, Memory and Studio exercises. They also link to `/think/session`, `/think/daily`, `/think/maths`, `/think/focus-session`, `/create/studio/<tool>`, and `/personal/feel/check-in`.
- **My Path** (`/path`) reads the shared goal from `/start`. It links to `/path/map`, `/path/recovery`, `/communicate/real-situations` and `/test-yourself/scores`.
- **Learn** (`/learn`, `/learn/tools`, `/learn/sessions`, `/learn/skill-architect/*`) depends on the master subject stored by `/skills` and `/learn`. Saved trees are listed in `/learn/sessions`.
- **Dashboard** (`/dashboard`) reads the view cookie to choose Overview or By skill. The child components it renders were not read.
- **Growth** (`/growth`) reads tasks, habits, weekly reviews and the Mind Gym practice log. The page code only calls read functions (`loadGrowth`, `loadWeekStrip`, `readUserData`); no write call appears in its own file.
- **Hubs** (`/general`, `/personal`, `/tools`, `/utilities`, `/practice`, `/linguistic`) send people to the apps listed in `docs/APP_CATALOGUE.md`.

## AI and external calls

- **No page in this folder calls a model directly.** The pages describe AI features (for example "The AI uses it as background in every learning tool" on `/learn`), but the calls happen in the tools they link to.
- **No external web service is called** from these pages. The RSS Feed Manager (`/general/rss/manager`) only renders its component. The feature folder `features/utilities/rss/` has `actions`, `lib` and `hooks` folders; how they fetch feeds was not read in this pass.
- **Personal data is read here.** Examples are the goal, the chosen field, the body and recovery log (on `/path`), the saved attempts with free-text responses (on `/gym/work`), and the signed-in e-mail address (on `/example/settings`). The eu-compliance-review applies to these pages: personal data is read and shown, and `/gym/work` and `/path` hold health-related and personal written entries.
- **Failure on screen.** If a store read fails, the page shows the message named in `flow.md` (for example "Your saved work could not be loaded. It has not been deleted. Reload to try again.") and the rest of the page keeps working.

## Open questions

- The shared `(authenticated)` layout was not read. Its navigation and sign-in gate are assumed from the page code, not checked.
- The route for an unknown address shows the app's not-found response. The text of that response was not read (it is outside the files assigned here).

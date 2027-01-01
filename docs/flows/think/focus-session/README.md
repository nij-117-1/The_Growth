# Focus session

Route: `/think/focus-session` (page file `webui/src/app/(authenticated)/think/focus-session/page.tsx`; `(authenticated)` is a route group and does not appear in the URL).

Catalogue line: "One task for one stretch of time, without distractions." (`docs/APP_CATALOGUE.md`, section Think.)

Page title: "Focus session". Metadata title: "Focus session" with the suffix "Mind Gym". The page is shared across all skills on purpose (its own note says so): focus time is not tied to one subject.

## Summary

The Focus session is a simple timer for one task. The learner types a task, picks 10, 15, 25, or 45 minutes, and starts. The timer counts down in the browser. The learner can count distractions ("I got distracted") while it runs, then finish. On finish, they say how it went ("Hard going", "Okay", or "Went well") and save the session. The page shows the last seven days of focus minutes and the latest ten saved sessions, and lets the learner start again with a recent task.

Terms used in this folder:

- **Focus session**: one saved run with a task, the planned and spent minutes, the number of distractions, and how it went.
- **Running session**: the run in progress, kept in the browser so it survives a page reload (`gym.focus.running`).
- **Distraction**: a count the learner adds each time they notice they were distracted.
- **Last 7 days**: a bar chart of minutes per day, ending today.

## Where it is reached

- Navigation board: the Think hub (`webui/src/app/(authenticated)/think/page.tsx`) lists it as "Focus session" with the blurb "One task, a timer, and a short look back.", in the group "Learn and apply".
- Category navigation: `webui/src/features/navigation/lib/nav-index.ts` lists "Mind Gym", "Focus session", `/think/focus-session`, and `webui/src/features/navigation/lib/category-nav.ts` maps the route to its icon.
- Mind Gym page: `webui/src/app/(authenticated)/gym/page.tsx` links to this route from the drill "Focus session" (10 minutes).
- Page description for search: `webui/src/features/navigation/lib/page-descriptions.ts`.
- Assistant search similarity: a test case maps "procrastinating" to this route (`webui/src/features/assistant/lib/similarity.test.ts`); it is a test, not a link.
- Only URL: `/think/focus-session`.

## Sub-apps, tabs, and modes

There are no tabs or modes. The page has one view with two parts side by side on wide screens:

- **Timer** (`webui/src/features/gym/focus/components/FocusTimer.tsx`): the start form, the countdown, the distraction count, the finish form, and "Save session".
- **Week and recent sessions** (`FocusWeek.tsx` and the page): the seven-day chart and the list of recent sessions.

The action code lives in the Mind Gym feature (`webui/src/features/gym/focus/`). This page is the Think route for it.

## Access

- The page is a server component with `force-dynamic`. It calls `validateIdentity()` and reads the learner's own focus list. The actions (`webui/src/features/gym/focus/actions.ts`) also call `validateIdentity()` before any change.
- The running timer is kept only in the learner's browser.

## Exits and outcomes

- **Start**: starts the timer (button "Start"; disabled until a task is typed).
- **Start again with the same task**: one-tap chips for recent tasks, each starts the timer with its task and planned time.
- **I got distracted (n)**: adds one to the distraction count while running.
- **Finish**: stops the countdown and opens the finish form.
- **Save session**: saves the run to the learner's focus list, writes a practice-log entry (`logPractice`), and calls the progress record (`recordSession`) with a log entry for the minutes. Outcome: "Saved. Take a short break."
- **Discard this session** (two taps, "Tap again to discard this session"): clears the running session without saving it.
- **Delete** (on a recent session, two taps): removes the saved session and its activity-log entry (`removeActivity`).
- **Back**: "← Think" returns to the Think hub.

## Open questions

- The page calls the practice log, the progress record, and the activity log when a session is saved. Their exact effects were read from the action code only.
- Layout at phone widths and the timer's behaviour in a background tab were not run in a browser.
- The clock for the week chart is read on the server when the page loads (`asOf`). A session that ends after midnight is counted by the date of the save.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, external calls.
- [flow.md](flow.md): pages, steps, and the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): stored records, fields, lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Architecture note: `../../webui/architecture.md`.

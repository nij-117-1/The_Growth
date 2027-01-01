# Counter & Countdown

## Summary

Counter & Countdown is one page with two tabs. The **Counter** tab keeps counts toward a target, with optional daily, weekly or monthly periods and a streak. The **Countdown** tab runs timed countdowns with start, pause, resume and reset. Both tabs save to the same per-user data file, so a countdown that is running keeps time after a page reload.

## Where it is reached

- Navigation: Personal, Tools group, as "Counter & Countdown".
- URL: `/tasks/counters` (the route lives under `webui/src/app/(authenticated)/tasks/counters/`; the group folder is not part of the URL).
- Redirects from old addresses: none found in `webui/next.config` or `features/navigation/lib/app-categories.ts`.

## Sub-apps, tabs, and modes

- **Counter** tab: count toward a target. Shares this app's data file. Its own design, not a separate app.
- **Countdown** tab: timed countdowns. Shares this app's data file. Its label reads "Countdown (N running)" while any timer runs.
- **Timers strip**: a strip above the Counter tab that lists running, paused and finished countdowns. It is part of the Counter tab view, not a mode.

## Access

- The page requires a signed-in user. The server page calls `validateIdentity()` (in `webui/src/features/identity/lib/auth-guard.ts`), which returns the username. Without a good session the person is sent to sign in.
- Every save action calls `validateIdentity()` again. The owner is never taken from the client.

## Exits and outcomes

- A counter or countdown is added, changed, reset or deleted, and the change is saved.
- A finished countdown shows "Time is up" and raises a toast and a browser notification from the app-wide reminder scheduler (see Connections in `architecture.md`).
- Nothing leaves the app. No AI is used.

## Open questions

- The browser notification and the beep (`features/tools/counters/lib/beep.ts`) were read, not run. Whether sound plays depends on the browser's audio policy.
- Layout at phone widths, and the light and dark themes, were checked by reading classes only. Not run in a browser.
- The agent-builder "habits" agent reads and writes the same data file. Its exact behaviour is described in `docs/flows/agents/README.md`, not here.

## Index

- [architecture.md](architecture.md): parts, request path, and connections to other apps.
- [flow.md](flow.md): the page, its steps and its on-screen text.
- [design.md](design.md): layout, patterns, colour roles and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): numbered requirements with status and source.

Related apps: [Reminders](../reminders/README.md) (the app-wide alert reads countdown end times), [Tasks](../tasks/README.md).

Architecture reference: [webui architecture](../../../webui/architecture.md).

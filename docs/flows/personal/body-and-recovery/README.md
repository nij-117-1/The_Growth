# Body and recovery

## Summary

A daily body log for My Path. The person notes how they slept and how they feel (energy, soreness, stress, pain), optionally adds training minutes, how hard it felt, and a note. The screen then gives a simple guide for how hard today should be: normal, go easy, or rest. It also shows the last seven days, a weekly load total, and gentle prompts to seek professional care when pain or low energy last.

This is a simple guide from the person's own answers. It is not a medical check. Nothing is sent to an AI model.

Terms used in this app:

- **Readiness:** the guide for today. One of "No advice yet", "A normal day", "Go easy today", or "Rest if you can".
- **Load:** minutes of training multiplied by how hard it felt (effort from 1 to 10). A day with no minutes or no effort has load 0.
- **Weekly load:** the load added up over seven days, for four weeks.
- **Preview:** today's guide worked from the answers typed so far, shown before saving, and labelled as not saved yet.

## Where it is reached

- **Route:** `/path/recovery`. The folders `(authenticated)` and `path` are not in the URL.
- **Navigation:** "Body and recovery" in the My Path area (`webui/src/config/navigation-areas.ts`). Also listed with its route in the page catalogue data (`webui/src/features/pages/data/pages.ts`).
- **From the Body home page:** the "How you feel today" button (`webui/src/features/body/components/BodyHome.tsx`).
- **From the Body next-action card:** a rest suggestion links here when the check-in says to hold back (`webui/src/features/body/lib/body.ts`).
- **Old addresses:** none found in `webui/next.config.ts` for this route.

## Sub-apps, tabs, and modes

- None. One page with a guide, a form, and three panels: "Your last 7 days", "Weekly load", and "Your entries".
- The form has a collapsed section "Training, effort and note (optional)".

## Access

- Signed-in people only. The page calls `validateIdentity` (`webui/src/features/identity/lib/auth-guard.ts`). A signed-out visitor is sent to `/login`.
- Saves and deletes run as server actions that check the session again.

## Exits and outcomes

- **Open Today** (after saving today) goes to `/path`.
- **Sleep times, timers and water are on the Body page** goes to `/personal/body`.
- **Feeling stressed? Take a few minutes** (shown when today's stress is 4 or 5) goes to `/personal/feel/stress` (see `../stressed-now/README.md`).
- **Work on sleep** (shown when the last seven days average under 7 hours) goes to `/personal/body/sleep`.
- Nothing is sent to an AI model.

## Open questions

- **Error handling:** the page's own comment says a failed read goes to an error screen. No error file exists in the My Path folder; the nearest one is the signed-in area's generic error screen. Which screen shows was read from the folder structure only; not run.
- **Thresholds:** the readiness and care rules are fixed numbers in the code (for example, sleep under 6 hours, energy 2 or lower). They are a simple guide and were not checked against clinical sources.
- **Today page:** the My Path Today page reads the same log and uses the same readiness rule (`webui/src/features/path/today/lib/plan.ts`). That page is not documented here.
- **Phone layout** and the history list at narrow widths were not run in a browser.

## Index

- `architecture.md`: the parts, the server split, and the request path.
- `flow.md`: the page, its states, and its on-screen text.
- `design.md`: layout on desktop and phone, colour roles, and interaction rules.
- `data.md`: the daily log record, its fields, and its lifecycle.
- `requirements.md`: numbered requirements with status and checks.

Related apps: [Body basics](../body-basics/README.md), [Sleep](../sleep/README.md), [Exercise timers](../exercise-timers/README.md), [Stressed now](../stressed-now/README.md), [Activity log](../activity-log/README.md).

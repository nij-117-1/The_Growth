# Body Basics

## Summary

Body Basics is the home page of the Body area. It gives one small step for today, shows what has been logged today and over the last seven days, and lets the person log water, food habits, movement, and a short five-minute self-check. Sleep is logged on a sub-page. The page is a simple guide, not a medical check. It says so on the page.

Terms used here:

- **Body area**: the group of pages for sleep, water and food, movement, timers and checks. The shared data is one document per person.
- **Plate habits**: four yes/no food habits for the day, such as "Vegetables or fruit at two meals".
- **Five minute check**: six easy tests (push-ups, sit-to-stand, brisk walk, toe reach, arms overhead, squat hold). Results are compared with the person's own earlier check only.
- **Readiness level**: a rest, easy or normal label that comes from the recovery check-in (`/path/recovery`). It changes the "For today" step.

## Where it is reached

- Personal category, "Start here", as **Body Basics** (`/personal/body`). The board is defined in `webui/src/features/navigation/lib/app-categories.ts`, and the board label is "Body Basics".
- Through the category sidebar: the Body pages use the Personal category's sidebar through `personal/body/layout.tsx`. No other page in this set links here.
- URL: `/personal/body`.
- Redirects from old addresses: none found for this page in the code read.

## Sub-apps, tabs, and modes

- **Sleep** (`/personal/body/sleep`): log last night's sleep, see the trend and bedtime. See `../sleep/README.md`. The Body page shows the last night's hours and links here.
- **Exercise Timers** (`/personal/body/timer`): timers for exercise and movement. The Body page links to "Timers", and the "For today" step can open a preset timer. See `../exercise-timers/README.md`.
- **Food diary** (`/personal/food-diary`): linked from the food card. See `../food-diary/README.md`.
- **Reminders** (`/tools/reminders`, which redirects to `/tasks/reminders`): linked from "Daily care and your data". See `../tasks/README.md` for the Tasks area.
- **How you feel today** (`/path/recovery`): linked from "Daily care and your data". Not one of this set of apps; not documented here.
- The page has no tabs.

All these pages share the same Body data document, except the food diary and the reminders, which have their own data.

## Access

- The page is in the `(authenticated)` route group, under `personal/body/layout.tsx`, which wraps the pages in the category sidebar.
- The server page calls `validateIdentity()` before reading the Body document and the recovery log.
- The page is set to be rendered on each request (`force-dynamic`), so the day shown is always current.
- Every write is a server action that gets the owner from `validateIdentity()`.

## Exits and outcomes

- "Start" on the "For today" card goes to the suggested place: the recovery page, the start check, a timer preset, or the movement section on this page.
- Each daily area on "Today so far" jumps to its card on the same page.
- Logging water, food habits, movement or the check changes the page at once (the returned document replaces the shown one).

## Open questions

- The "Delete Body data" button confirm text names sleep, water, movement and checks. The action empties the whole Body document, which also clears food habits, water, wind-down ticks, the age group setting and any experiment. See `flow.md` and `data.md`. Needs a decision.
- The Body page renders its own error block ("Your Body data could not be loaded. Nothing was lost or changed.") and loading text ("Loading your Body page…"). Not run in a browser to see them.
- Layout at phone and desktop widths was read from code only.

## Index

- [architecture.md](architecture.md)
- [flow.md](flow.md)
- [design.md](design.md)
- [data.md](data.md)
- [requirements.md](requirements.md)

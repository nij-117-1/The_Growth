# Figure drawing timer

## Summary

The Figure drawing timer is a practice tool for gesture drawing. The person draws a whole figure quickly, one pose at a time, while a countdown runs. Each pose is either a random stick figure drawn by the app or one of the person's own reference pictures. Sessions are saved as practice results so the person can see how many sessions and poses they have done this week and in total.

In the catalogue it sits in the Create category, in the **Practise** group, with the one-line purpose "Draw whole poses against a timer." (`docs/APP_CATALOGUE.md`, section "## Create (14)").

Terms used in this document:

- **Pose**: one drawing of a figure, shown for the chosen time.
- **Session**: one run of the timer, from "Start drawing" until the last pose ends or the person presses "Stop and save".
- **Studio**: a craft area inside Craft Studios, for example Drawing and art. Its tools are listed on that studio's page.
- **Practice result**: one saved row per finished session, kept in the person's practice log.

## Where it is reached

- **Navigation board**: Create, **Practise** group, "Figure drawing timer".
- **Studio page**: Craft Studios, then Drawing and art (`/create/studio/art`), under "Drawing and art tools". The card text is "Draw timed poses, one after another."
- **Mind Gym page**: `/gym` lists the studio tools as drills. The drill links to `/create/studio/figure-timer`.
- **URL**: `/create/studio/figure-timer`. The page file is `webui/src/app/(authenticated)/create/studio/figure-timer/page.tsx`. The route group `(authenticated)` is not part of the URL.
- **Redirect from an old address**: `/gym/studio/figure-timer` moves permanently to `/create/studio/figure-timer`. The rule is `/gym/studio/:path*` in `webui/next.config.ts`.
- **Back link**: "← Drawing and art", to `/create/studio/art`.

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs**: None.
- **Modes**: None. The one screen has a setup view and a session view. Both use the same page.

## Access

- **Login**: required. The Create layout (`webui/src/app/(authenticated)/create/layout.tsx`) calls `validateIdentity()`. If nobody is signed in, the person is sent to the login page.
- **Server-side check**: `readStudioResults()` in `webui/src/features/gym/studio/data.ts` calls `validateIdentity()` and reads results for that person only. The save action `logStudioAction` in `webui/src/features/gym/studio/actions.ts` calls `validateIdentity()` again and never trusts a name sent from the browser.
- **Other roles**: no extra role check in the code for this page.

## Exits and outcomes

- **Back link**: "← Drawing and art" returns to the studio page. Nothing is saved by leaving.
- **Finish**: the last pose ends, or "Stop and save" is pressed. Both end the session and save one result (see `flow.md`).
- **After a session**: "Draw again" starts a new session with the same settings. "Change settings" closes the finished card and shows the setup form.
- **Leaving during a session**: the session is not saved. The app has no warning on leaving, and no draft is kept.

## Architecture and design summary

- **Parts**: a server page, a shared frame, one client component that holds the whole timer, and shared result helpers. Details are in `architecture.md`.
- **Screens**: setup form, timed session, finished card. Layout and patterns are in `design.md`.
- **Stored data**: one practice-log entry and one activity-log entry per saved session. Fields are in `data.md`.
- **Pages and steps**: in `flow.md`.
- **What is built and what is not**: in `requirements.md`.

## Open questions

- Checked by reading only: the timer logic (countdown, pause, resume, advance at zero) was read in `FigureTimer.tsx`. It was not run in a browser.
- Not checked: how the countdown behaves when the browser tab is hidden. The code compares the clock with a stored end time, so it should catch up, but this was not tested.
- Not checked: button heights on phones at real widths. The Create layout raises touch sizes between 768 and 1024 pixels only (see `design.md`).
- The test files `webui/src/app/(authenticated)/create/studio/figure-timer/figure-timer.test.ts` and `webui/src/features/gym/studio/lib/figure-session.test.ts` were not run.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, connections, and external calls.
- [flow.md](flow.md): numbered steps and the one page specification.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): stored records, fields, lifecycle, and the example record.
- [requirements.md](requirements.md): numbered requirements with status, acceptance checks, and sources.
- Related: [Craft Studios](../craft-studios/README.md), [Colour trainer](../colour-trainer/README.md), Practice Log app (organise category, not yet documented in this folder), [Visual Feedback](../visual-feedback/README.md).
- Platform architecture: [webui architecture](../../../webui/architecture.md).

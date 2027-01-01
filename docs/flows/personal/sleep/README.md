# Sleep

## Summary

A sleep log for the Body area. The person records each night (bedtime, wake time, and an optional feel score from 1 to 5), sees the last four weeks of hours against a goal, sets a target bedtime with a daily wind-down reminder, ticks a five-step wind-down checklist for tonight, and can run one five-night sleep experiment at a time.

Terms used in this app:

- **Morning of:** the day the person woke up. A night is filed under this date.
- **Hours:** the time from bed to wake, rounded to the nearest quarter hour. A night may cross midnight.
- **Goal:** 7 hours for adults, 8 hours for teenagers. Set from the age group in the Body settings.
- **Wind-down:** the hour before bed. The reminder time is 30 minutes before the target bedtime.
- **Experiment:** one change tried for five nights, such as "No phone in bed".

## Where it is reached

- **Route:** `/personal/body/sleep`. The folders `(authenticated)` and `personal/body` in the source path are not part of the URL.
- **From the Body home page:** "Log last night" (or "Sleep trend and bedtime" once a night is logged). Source: `webui/src/features/body/components/BodyHome.tsx`.
- **From the Body today card:** "Log last night's sleep" or "Slept {n} hours". Source: `webui/src/features/body/components/BodyTodayCard.tsx`.
- **From the recovery page:** "Work on sleep", shown when the last seven days average under 7 hours. Source: `webui/src/app/(authenticated)/path/recovery/` (via `webui/src/features/path/recovery/components/Overview.tsx`).
- **Navigation:** the search index lists "Sleep" under "Body" (`webui/src/features/navigation/lib/nav-index.ts`). The category list and description are in `app-categories.ts` and `page-descriptions.ts`.
- **Old addresses:** `/body/:path*` and `/wellbeing/body/:path*` redirect permanently to `/personal/body/:path*` (see `webui/next.config.ts`).

## Sub-apps, tabs, and modes

- None as tabs. The page has sections: log a night, last four weeks, bedtime, tonight's wind-down, and this week's experiment.
- The experiment is one of four choices. Only one runs at a time.

## Access

- Signed-in people only. The page calls `validateIdentity` (`webui/src/features/identity/lib/auth-guard.ts`). The Body folder's layout is shared with the timer page.
- Every save runs as a server action that checks the session again.

## Exits and outcomes

- **Back to Body** goes to `/personal/body` (see `../body-basics/README.md`).
- **Save night** saves the night and shows "Saved: {n} hours."; it also copies the hours into the recovery log for that day.
- **Save bedtime** saves the target bedtime or removes it.
- **Calendar reminder** downloads a calendar file for the wind-down time (this is created in the browser).
- Nothing is sent to an AI model.

## Open questions

- **Calendar file format:** the reminder is built by `webui/src/features/tools/reminders/lib/calendar.ts`. Its file format was not read for this document.
- **Goal numbers:** the 7 and 8 hour goals are taken from the code's own comment, which cites CDC and NHLBI guidance. They were not checked against those sources.
- **Phone layout** and the bars' readability at small widths were not run in a browser.

## Index

- `architecture.md`: the parts, the server split, and the request path.
- `flow.md`: the page, its sections, and its on-screen text.
- `design.md`: layout on desktop and phone, colour roles, and interaction rules.
- `data.md`: the stored Body record (nights, settings, checklist, experiment) and the activity entries.
- `requirements.md`: numbered requirements with status and checks.

Related apps: [Body basics](../body-basics/README.md), [Body and recovery](../body-and-recovery/README.md), [Exercise timers](../exercise-timers/README.md), [Activity log](../activity-log/README.md).

# Sleep: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/body/sleep/page.tsx`): a server page, marked to render on each request. It checks the session, takes today's date from the device day, reads the Body record, and passes both to the screen. Sets the title "Sleep | Body".
- **Device day** (`webui/src/features/device-day/server.ts`, `DeviceDaySync.tsx`, `cookie.ts`): the page uses the person's calendar day, taken from a cookie the browser sets. It falls back to the server's day when the cookie is more than two days away.
- **Screen** (`webui/src/features/body/components/SleepCoach.tsx`): the client component with the log form, the trend, the bedtime form, the wind-down checklist, and the experiment. It uses a strip (`SleepStrip.tsx`) for the bars and a two-tap delete (`TwoTap.tsx`) for nights.
- **Body rules** (`webui/src/features/body/lib/body.ts`): hours from bed and wake, the goal by age group, the four-week trend, and the normaliser that drops malformed records.
- **Sleep view rules** (`webui/src/features/body/lib/sleep-view.ts`): the usual bed and wake times, the 28 bars, the checklist toggle, and the goal gap wording.
- **Body types** (`webui/src/features/body/types.ts`): the schemas for a night, the settings, the wind-down day, the checklist steps, and the experiments.
- **Server actions** (`webui/src/features/body/actions.ts`): `saveNightAction`, `deleteNightAction`, `saveSettingsAction`, `setWindDownAction`, `startExperimentAction`, and `toggleExperimentAction`. All check the session first.
- **Body store** (`webui/src/features/body/lib/store.ts`): reads and writes the Body record, and copies the night's hours into the recovery log.
- **Recovery log store** (`webui/src/features/path/lib/store.ts`) and recovery rules (`webui/src/features/path/recovery/lib/recovery.ts`): receive the copied hours.
- **Calendar helper** (`webui/src/features/tools/reminders/lib/calendar.ts`): builds the reminder that the person downloads.
- **Shared layout:** the Body folder's layout (`webui/src/app/(authenticated)/personal/body/layout.tsx`), its loading text, and its error screen (`error.tsx`). The personal area layout adds larger touch targets between the medium and large breakpoints.

## Server and browser split

- **Browser:** the form values, the preview of hours, the bars, the checklist ticks (shown at once), the experiment display, and the calendar download.
- **Server:** checks the session, checks the night with the schema, rejects future dates, saves the night into the Body record, copies the hours into the recovery log, and writes an activity entry.
- **Why it matters:** the "today" date used for future-date checks and wind-down ticks is the device day from the cookie, so a phone in another time zone is not told a day is in the future.

## Request path

```
Page load
  → server: check session → read device day → read Body record → pass to screen
Save night
  → browser: form → server action saveNightAction
  → server: check session → check night with schema → reject if date is after today
  → server: replace any night on the same date → write Body record
  → server: copy hours into recovery log for that date → activity entry "Sleep log"
  → server: refresh the Body pages → browser shows "Saved: {n} hours."
Wind-down tick
  → browser: tick shown at once → server action setWindDownAction
  → server: check step → set tick for today → on failure, browser restores the old state
Bedtime save
  → server action saveSettingsAction → Body record updated → browser shows the bedtime line
Calendar reminder
  → browser: builds a calendar file from the bedtime → download (no server call)
```

## Connections to other apps

- **Body and recovery** uses the sleep hours for each day (the recovery log) and shows "Work on sleep" when the last seven days average under 7 hours.
- **Body basics** (the Body home page) shows last night's sleep in its today card and links here.
- **Exercise timers** shares the same Body record and the same Body pages.
- **Activity log** receives "Sleep log" entries, one per night, and loses them when the night is deleted.

## AI and external calls

- **No AI model is called.** The Body actions file states that nothing is sent to an AI.
- **No external service** is called by this page. The calendar file is built and downloaded in the browser.
- **On failure:** the person sees the server's message or "Could not reach the server. Your entry is still here."; a failed wind-down tick is undone on screen. Nothing comes back from a model.
- **eu-compliance-review applies:** the record holds health-related sleep information and a feel score, and it is copied into the recovery log. Review retention, the "not a medical check" wording, and access rules.

See also the project architecture in [../../../webui/architecture.md](../../../webui/architecture.md).

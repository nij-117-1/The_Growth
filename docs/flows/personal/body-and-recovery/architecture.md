# Body and recovery: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/path/recovery/page.tsx`): a server page. It checks the session, reads the daily log, turns it into readable entries, takes the device's day, and passes them to the screen. It sets the title "Body and recovery | My Path".
- **Loading state** (`loading.tsx` in the same folder): a skeleton of the heading, the guide, and the two columns, with a screen-reader line "Loading your body log".
- **Screen** (`webui/src/features/path/recovery/components/RecoveryApp.tsx`): the client component. It holds the list of entries, the day being edited, the draft, the preview, and the messages.
- **Form** (`webui/src/features/path/recovery/components/LogForm.tsx`): the day picker, the answer scales, the pain choice, the optional training section, and the save button.
- **Overview** (`webui/src/features/path/recovery/components/Overview.tsx`): the guide for today (`TodayAdvice`), the last seven days (`WeekGlance`), and the weekly load (`WeeklyLoad`). It also holds the wording for each guide level.
- **History** (`webui/src/features/path/recovery/components/History.tsx`): the entries list, with edit, two-tap delete, delete-all, paging, and the spreadsheet download.
- **Server actions** (`webui/src/features/path/recovery/actions.ts`): `saveDayLogAction`, `deleteDayLogAction`, and `deleteAllDayLogsAction`. All check the session first.
- **Recovery rules** (`webui/src/features/path/recovery/lib/recovery.ts`): the entry schema, the save rule (one entry per day, keep two years), the date checks, the reasons, the loads, the weekly totals, the big-jump check, the care prompts, the spreadsheet text, and the example answers.
- **Readiness rule** (`webui/src/features/path/lib/readiness.ts`): turns an entry into normal, easy, rest, or unknown.
- **Shared store** (`webui/src/features/path/lib/store.ts`): reads and writes the log under the namespace "path.body", through the user-data store.
- **Body copies:** the Body area writes sleep hours (`webui/src/features/body/lib/store.ts`) and the timer writes training minutes (`webui/src/features/body/actions.ts`) into this same log.
- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): receives "Body check-in" for each saved day.

## Server and browser split

- **Browser:** the draft answers, the live preview of today's guide, the chosen day, the paging, the messages, and the spreadsheet download (made in the browser from the list shown).
- **Server:** checks the session, checks the entry with the schema, refuses empty entries, refuses dates in the future and dates more than two years back, saves the entry for that day (replacing an earlier one), and writes the activity entry.
- **Why it matters:** the server's day decides what "today" means for the date checks, so a device far from the server's clock is corrected by the device-day cookie.

## Request path

```
Page load
  → server: check session → read log → keep readable entries → read device day → pass to screen
  → browser: guide for today (from saved entry), last seven days, weekly load
Typing
  → browser: live preview for today (no server call)
Save
  → browser: server action saveDayLogAction(entry)
  → server: check session → check schema → refuse if empty → check date (not future, not over two years)
  → server: replace the day's entry, drop entries over two years → revalidate the page
  → server: activity entry "Body check-in" for that day
  → browser: shows "Saved." with the guide for today (and "Open Today" when today)
Delete (two taps) or delete all (two taps)
  → server: remove entry or all entries → remove activity entries → browser updates the list
```

## Connections to other apps

- **Sleep** writes the night's hours into this log for the morning's date, and clears them when that night is deleted.
- **Exercise timers** adds saved training minutes to the day's log.
- **Body basics** (Body home) reads the log for its today card and links here.
- **My Path Today** reads the same log and uses the same readiness rule (not documented here).
- **Stressed now** is linked when today's stress is high.
- **Activity log** receives "Body check-in" entries, and loses them on delete.

## AI and external calls

- **No AI model is called.** The server actions file states that nothing is sent to an AI.
- **No external service** is called. The spreadsheet file is made in the browser.
- **Care prompts** are fixed text, shown when pain or low energy lasts. They are not a diagnosis.
- **On failure:** the person sees "That could not be saved. Please try again." (server) or "Could not reach the server. Your answers are still here, so try again." (browser); the form keeps its answers. A failed read shows the signed-in area's error screen. Nothing comes back from a model.
- **eu-compliance-review applies:** the log holds health information (sleep, soreness, pain, stress, notes). The History section states retention of up to two years and that it is not sent to AI. Review access and the notice.

See also the project architecture in [../../../webui/architecture.md](../../../webui/architecture.md).

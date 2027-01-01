# Practice Log: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/organise/practice-log/page.tsx`): loads the page data on the server and renders the page. `dynamic = "force-dynamic"`, so the data is current. The Organise area layout is `webui/src/app/(authenticated)/organise/layout.tsx`.
- **Page component** (`webui/src/features/practice/practice-log/components/PracticeLogPage.tsx`): the heading, the week strip, the three tabs, the save messages, and the error line. Client component.
- **Components** (same folder):
  - `SessionForm.tsx`: the log form (date, skill, minutes, type, focus, effort, feel, notes, next time). Also the quick minute buttons (15, 30, 45, 60, 90).
  - `SessionList.tsx`: the saved sessions, newest first, each with Edit, AI debrief, and Delete.
  - `TimerPanel.tsx`: the round timer. Phases, presets, custom rounds, cues, and "Save as session".
  - `InsightsPanel.tsx`: the weekly stats, target bar, streaks, weekly bars, and a table of the last eight weeks.
  - `WeekStrip.tsx`: one cell per day of this week (Monday first), the week total, and the streak.
  - `fields.tsx` and `useTwoTap.ts`: shared field and two-tap helpers.
- **Server actions** (`webui/src/features/practice/practice-log/actions.ts`): `loadPracticeLogAction`, `savePracticeSessionAction`, `deletePracticeSessionAction`, `debriefPracticeSessionAction`. Each takes the owner from the signed-in identity and the active subject from the server. Each returns the refreshed page data.
- **Page data** (`lib/page-data.ts`, `lib/data.ts`): builds the page data for the active subject.
- **Pure rules** (`lib/`):
  - `sessions.ts`: checks and cleans a session (date not in the future, minutes 1 to 600, effort 1 to 10, feel 1 to 5, type, skill name).
  - `week.ts`, `dates.ts`: week starts on Monday; the "Saved N min" text.
  - `insights.ts`, `summary-calc.ts`, `summary.ts`: streaks, target ratio, the eight-week series, and the overload note.
  - `timer.ts`: the timer maths: segments, elapsed time, pause, reset, formatting, and the minutes to log.
  - `debrief.ts`: builds the debrief request and reads the answer.
  - `store.ts`: reads and writes the per-user sessions list under a file lock, for the active subject only.
- **Shared types** (`types.ts`): session fields, limits, type labels, and the insight shapes.

## Server and browser split

- The browser holds the form values and the timer state. The timer runs in the browser only; its minutes are sent to the form, not saved on their own.
- The server checks every session again and stores it. It returns the full page data after each change.
- The date the browser sends ("today") is used for the week view, and the server checks the date is not in the future.

## Request path

```text
Save session (SessionForm)
  → savePracticeSessionAction(input, clientToday)       [server action]
  → validateIdentity(); getMasterSubjectScope()
  → checkSession (sessions.ts): date, minutes, effort, feel, type, skill
  → updateSessions(username, scope, change)              [store.ts, file lock]
  → recordActivity(username, "Practice session", minutes)  [activity log]
  → loadPracticeLogData(...) → page data
  → page shows "Saved N min. This week: …"
```

```text
Timer → "Save as session" (TimerPanel)
  → onSave(minutesForLog(elapsed), note)
  → the Log tab opens with Minutes filled and the banner
     "Minutes filled in from the timer. Add how it went, then save."
  → normal save (above)
```

```text
AI debrief (SessionList)
  → debriefPracticeSessionAction(id, clientToday)
  → debriefSession(session, insights)                    [debrief.ts]
      → getLlmForCurrentUser({ tier: "light" })  [features/ai]
      → runStructured (no subject context)
  → debrief stored on the session → "AI-generated" card
```

## Connections to other apps

- Saved sessions add entries to the [Activity log](../../personal/activity-log/README.md) under the craft area, and remove them on delete.
- The weekly target comes from the subject profile (hours per week), managed outside this app.
- [Boxing Coach](../../wellbeing/boxing-coach/README.md) reads this log's recent sessions to plan a session. Completing a Boxing Coach session can add a session here (when the subject is a boxing subject or already has Boxing Coach progress), and always adds a body-area Activity log entry.

## AI and external calls

- **What runs on the server**: the debrief model call (`debrief.ts`), using the signed-in user's model configuration, light tier.
- **What user data is sent**: the one session (skill, focus, type, minutes, effort, feel, notes, the "next time" text, date), a summary of the recent weeks (minutes, sessions, and average effort), and a variation seed. No master subject context is sent (the plain AI runner is used).
- **What comes back**: a reflection, what to keep, and what to adjust. Stored on the session with a time stamp.
- **On failure**: "Could not make the debrief." and the session is unchanged.
- **Disclosure**: the debrief card shows the label "AI-generated" and the note "Not professional or medical advice. To check your form, film yourself and compare it with an instructional video."
- **eu-compliance-review applies**: session notes (which may include health details) go to a model. Check the notice and the data retention of debriefs.

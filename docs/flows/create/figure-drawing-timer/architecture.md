# Figure drawing timer: architecture

## Parts

- **Page (server component)**: `webui/src/app/(authenticated)/create/studio/figure-timer/page.tsx`. It reads the person's saved studio results on the server, then renders the frame and the timer. It also sets the page title "Figure drawing timer | Studio".
- **Frame**: `webui/src/features/gym/studio/components/ToolFrame.tsx`. Draws the back link "← Drawing and art", the heading, and the blurb. It is shared by the studio tools.
- **Timer (client component)**: `webui/src/features/gym/studio/components/FigureTimer.tsx`. Holds the setup form, the timed session, the progress strip, the stick-figure drawing, the reference-picture view, and the finished card. It is the only part that runs the countdown.
- **Stick figure**: an SVG inside `FigureTimer.tsx` (`Figure`). It draws the pose from the data made by `randomPose`.
- **Progress strip**: `Progress` inside `FigureTimer.tsx`. One segment per pose.
- **Result hook**: `webui/src/features/gym/studio/components/results.tsx`. `useResults` keeps the results on screen, adds each new one at once, and sets a flag when saving fails. `ProgressNote` is not used by this tool.
- **Save action (server)**: `logStudioAction` in `webui/src/features/gym/studio/actions.ts`. It checks the input with a schema, writes a practice-log entry, and writes one activity-log entry.
- **Read helper (server only)**: `readStudioResults` in `webui/src/features/gym/studio/data.ts`. Reads the practice log and turns its studio entries into rows for the page.
- **Pure rules**:
  - `webui/src/features/gym/studio/lib/pose.ts`: `randomPose` (random figure), `clock` (m:ss text).
  - `webui/src/features/gym/studio/lib/figure-session.ts`: `durationText`, `planText` (the plan sentence), `figureSummary` (this week and all time).
  - `webui/src/features/gym/studio/lib/results.ts`: `StudioRow` type and `rowsFor` (the rows for one activity prefix).
- **Shared empty state**: `EmptyState` from `webui/src/features/common/components/states.tsx`.
- **Stores used by the save action**:
  - Practice log: `webui/src/features/gym/practice/lib/store.ts` (`logPractice`, `readPracticeLog`).
  - Session record and activity log: `webui/src/features/gym/progress/lib/store.ts` (`recordSession`), which calls `webui/src/features/activity-log/lib/store.ts` (`recordActivity`).
  - Both sit on the per-user file store `webui/src/features/user-data/lib/user-data-store.ts`.

## Server and browser split

- **Server**: the page read, the identity check, reading the practice log, the save action, and writing the files. All per-person data is decided on the server. The browser never sends a username.
- **Browser**: the countdown, the pose choice, the pictures the person chooses, the chime, and the screens. Nothing the browser sends can change who the result belongs to.
- **Why it matters**: the timer runs in the browser, so a person who closes the page mid-session loses that session. The only point that writes to storage is the save action, which runs when the session ends (see `flow.md`).
- **Pictures stay in the browser**: files chosen with "Use your own pictures (optional)" become object URLs in memory. They are never sent to the server and are not stored in the browser's database.

## Request path

```text
Open /create/studio/figure-timer
  Page (server) → readStudioResults() → validateIdentity() → readPracticeLog(username) → data folder file
  Page → FigureTimer (browser) with the rows and today's date

Finish or Stop and save (browser)
  FigureTimer → useResults.save() → logStudioAction (server action)
    → validateIdentity() → schema check (activity, correct, total)
    → logPractice(username, {kind: "studio", activity, correct, total, ms: null}) → practice-log file
    → recordSession(username, {key: "gym:studio:<random id>", log: {...}}) → activity-log file
    → returns { ok: true } or { ok: false }
  FigureTimer shows "That session was not saved. You can keep practising." when ok is false
```

## Connections to other apps

- **Craft Studios**: the Drawing and art studio page (`/create/studio/art`) lists this tool and links back to it. The studio page is documented in [Craft Studios](../craft-studios/README.md).
- **Colour trainer**: the same studio, the same frame, and the same save path. See [Colour trainer](../colour-trainer/README.md).
- **Practice Log**: it reads the same practice log file, where this tool's entries are stored. The Practice Log app (organise category) is not documented in this folder yet.
- **Activity log**: each saved session is one entry in the activity log. The activity log is not documented as an app in this folder; the code is in `webui/src/features/activity-log/`.
- **Related studio tool**: the Drawing and art studio lists Visual Feedback as a related tool. See [Visual Feedback](../visual-feedback/README.md).

## AI and external calls

- **AI model**: none. The timer does not call a model and has no AI feedback.
- **External services**: none. The chime uses the browser's Web Audio API (`webui/src/features/gym/studio/components/audio.ts`).
- **User data sent**: the save action receives the activity name, the number of poses drawn, and the number of poses planned. No pictures, no images, and no free text are sent.
- **Failure the person sees**: if the save fails, the finished session still shows on screen and the message "That session was not saved. You can keep practising." appears.
- **eu-compliance-review applies**: the saved results are personal data linked to the signed-in person, so a review of retention and access is needed. Pictures are not stored.

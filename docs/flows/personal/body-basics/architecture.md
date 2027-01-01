# Body Basics: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/body/page.tsx`): a server page. Checks the person, reads the Body document and the recovery log, gets the device day and the readiness level, and renders `BodyHome`. Sets the page to render on each request.
- **Layout** (`webui/src/app/(authenticated)/personal/body/layout.tsx`): wraps the Body pages in the category area shell (the sidebar of the Personal category).
- **Error and loading** (`.../personal/body/error.tsx`, `.../loading.tsx`): the error block with "Try again" and the loading line.
- **BodyHome** (`webui/src/features/body/components/BodyHome.tsx`, browser): the whole page: the "For today" card, today's links, the seven-day strip, the sleep, water and food, and movement cards, the five-minute check, and the data card. Holds the document in state and replaces it with each result.
- **TwoTap** (`webui/src/features/body/components/TwoTap.tsx`): the two-tap delete button used for the check and all Body data.
- **body.ts** (`webui/src/features/body/lib/body.ts`, pure): empty document, normalising stored data, sleep hours, the week summary, the "For today" step, the check placement, the sleep trend.
- **types.ts** (`webui/src/features/body/types.ts`): the schemas for sleep, settings, movement, checks, plate habits, wind-down steps and the whole document.
- **store.ts** (`webui/src/features/body/lib/store.ts`, server-only): reads and updates the Body document, and copies sleep and training minutes into the recovery log.
- **actions.ts** (`webui/src/features/body/actions.ts`, server actions): save settings, water, plate habits, movement, checks and deletes.
- **Shared rules used here**: the device day (`webui/src/features/device-day/server`), the food-diary day helpers (`features/tools/food-diary/lib/days`), the readiness rule (`features/path/lib/readiness`), the recovery log (`features/path/recovery/lib/recovery`, `features/path/lib/store`), and the activity log.

## Server and browser split

- The server builds the first page from stored data, with the device day and the readiness level already applied.
- The browser holds the document and changes it one action at a time. Each change is sent as a small server action, which reads the stored document again, applies the change under a lock for that user, and returns the whole document. The browser then shows that result.
- Why it matters: two tabs do not overwrite each other silently, because each change is applied to the stored copy on the server.

## Request path

```
Page → validateIdentity → getDeviceDay → readBody + readDayLogs → bodyToday (readiness) → BodyHome
Add a glass → addWaterAction(+1) → validateIdentity → getDeviceDay → updateBody → revalidatePath → document returned
Log movement → addMoveAction → validateIdentity → getDeviceDay → updateBody → addTrainingMinutes (recovery log) → recordActivity → document returned
Delete all Body data → deleteBodyDataAction → readBody → emptyDoc → updateBody → removeActivity for each sleep, move and check
```

## Connections to other apps

- **Sleep** (`../sleep/README.md`): uses the same Body document for nights, through `saveNightAction` and `deleteNightAction`. Deleting a night takes back the sleep copied to the recovery log. The Sleep screen itself was not read.
- **Exercise timers** (`../exercise-timers/README.md`): the timer sends a training minute count to `addMoveAction` through the device day.
- **Recovery and readiness** (`/path/recovery`): reads the readiness level to choose the "For today" step, and receives copies of sleep hours and training minutes.
- **Food diary** (`../food-diary/README.md`): a link only. Its data is separate.
- **Tasks area** (`../tasks/README.md`): the reminders link leads to the reminders page.
- **Activity log**: each sleep night, movement session and check adds one entry. Deleting removes it.

## AI and external calls

- No model call on this page. The Body actions do not import the model client. Checked by search of `webui/src/features/body`.
- No outside service is called from this page.
- The Body help text says that Body entries are not sent to an AI on their own. It also says that the AI sessions in My Path get a pace (rest, easy or normal) worked out partly from sleep and check-ins. That pace is computed on the server in the path code, not here. Not traced further.
- Personal data: sleep times, water, food habits, movement, and check results. **eu-compliance-review applies** (retention, deletion, and the copy into the recovery log).

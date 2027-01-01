# Pause and Reframe: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/feel/pause/page.tsx`): a server page. It checks the person, reads their calm-moment record, and builds the pause history.
- **Breathing** (`webui/src/features/gym/feel/components/Breathing.tsx`, browser): the whole pause. Holds the minute choice, the strength before and after, the timer, the phase, the change choice, and the save state.
- **PauseRecord** (`.../components/PauseRecord.tsx`, server-rendered, no state): the "Your pauses" card.
- **HelpNow and PracticeLine** (`.../components/SafetyNote.tsx`): the help panel and the practice line.
- **Chip** (`.../components/Chip.tsx`): the choice buttons for minutes, strength and change.
- **breath.ts** (`.../lib/breath.ts`): the timing. Four seconds in, six out, with `breathAt(second)` giving the phase.
- **pause.ts** (`.../lib/pause.ts`): pure rules. `pauseHistory` keeps the pauses made on this page (breathe with no feeling family), counts them and how many ended "better". `describePause` writes the one-line summary. `strengthWord` turns a number into its word.
- **calm.ts** (`.../lib/calm.ts`): the change choices (`CHANGES`) and the calm-moment schema.
- **inner-store.ts** (`.../lib/inner-store.ts`, server-only): reads the calm-moment record.
- **saveMomentAction** (`.../actions/inner.ts`, server action): validates and saves one pause. Adds one activity entry.

## Server and browser split

- The history is read on the server, so the record is in the first paint.
- The timer, the phase and the choices run in the browser.
- The browser clock drives the timer (`Date.now()` against the start time), so a background tab still ends on time.
- The save is the only server call. If it fails, the browser keeps the answers and offers a retry.

## Request path

```
Page → validateIdentity → readInner → pauseHistory → PauseRecord
Finished pause → Breathing (browser) → saveMomentAction → validateIdentity → zod check → updateInner → recordActivity("Two-minute calm")
```

## Connections to other apps

- **Feel front page** (`../feel/README.md`): links here, and the record it reads is the same one.
- **Reframe exercise** (`/gym/x/feel-reframe`): linked as the next step. Documented in the shared gym doc.
- **Feeling patterns** (`/personal/feel/patterns`): linked as the next step.
- **Activity log**: one entry per save, labelled "Two-minute calm".

## AI and external calls

- No model call on this page. No outside service is called.
- Personal data: the strength ratings and the chosen change are personal data, stored per account. **eu-compliance-review applies** to the record and its retention.

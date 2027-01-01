# Stressed now: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/feel/stress/page.tsx`): a small server page. It sets the browser title and renders `StressNow`. It reads no data.
- **StressNow** (`webui/src/features/gym/feel/components/StressNow.tsx`, browser): holds the draft, the worry list, the pick and the breathing flag. Draws the three-step progress line, the worry form, the sort buttons and the pick section.
- **StressBreath** (`.../components/StressBreath.tsx`, browser): the two-minute breathing guide. Its circle grows on the in-breath and eases on the out-breath. Under reduced motion only the words and timer change.
- **BackToFeel** (`.../components/BackToFeel.tsx`): the "← Feel" link and the help panel.
- **SafetyNote and PracticeLine** (`.../components/SafetyNote.tsx`): the safety panel (shown only when the words look like danger) and the practice line.
- **safety.ts** (`.../lib/safety.ts`): a pure check that returns true when the text matches a small list of danger phrases.
- **breath.ts and calm.ts** (`.../lib/`): the breathing timing (4 seconds in, 6 out) and the wording of the breathing steps.
- **recordDrillAction** (`.../actions/inner.ts`, server action): records that a stress sort was done.

## Server and browser split

- The page is sent from the server and then runs in the browser. Worries, sorts and the pick exist only in browser memory.
- The server is used once, for the drill record, and only when a worry is first picked. The server never receives the text of the worries.
- Why it matters: closing or reloading the page clears everything the person typed. That is intended and the page says so.

## Request path

```
Page → StressNow (browser state only)
Pick a worry (first time from no pick) → recordDrillAction("stress") → validateIdentity → recordActivity("Stress sort")
```

## Connections to other apps

- **Feel** (`../feel/README.md`): the front page links here.
- **Activity log**: the drill adds one entry labelled "Stress sort".
- **Shared gym exercises**: none on this page.

## AI and external calls

- No model call. No outside service is called.
- The text typed here is not sent anywhere. The only thing sent to the server is the word "stress" for the drill record.
- Personal data: the worries are personal text, but they are not stored. **eu-compliance-review applies** to the activity entry only in the sense that it is personal activity data. Retention of that entry follows the activity log.

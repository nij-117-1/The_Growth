# Feel: architecture

## Parts

- **Front page** (`webui/src/app/(authenticated)/personal/feel/page.tsx`): a server page. It checks the person, reads their check-ins and calm-moment record, builds the record summary, and renders the hub.
- **AppHub** (`webui/src/features/gym/components/AppHub.tsx`): draws the title, tagline and grouped cards. It is shared with other gym apps. Feel passes its own extra cards in.
- **HowNow** (`webui/src/features/gym/feel/components/HowNow.tsx`, browser): the feeling chips, the strength chips, and the three links under the card.
- **MatchedAction** (`.../components/MatchedAction.tsx`, browser): shows the one action for the chosen feeling and asks how strong it is afterwards. Saves the result.
- **TwoMinutes** (`.../components/TwoMinutes.tsx`, browser): shows the action's steps and a two-minute timer.
- **YourRecord** (`.../components/YourRecord.tsx`, server-rendered, no state): shows the last check-in and the most helpful action.
- **SafetyNote / HelpNow / PracticeLine** (`.../components/SafetyNote.tsx`): the crisis-help panel and the practice line.
- **Chip** (`.../components/Chip.tsx`): one choice button, used for feelings, strengths and changes.
- **record.ts** (`.../lib/record.ts`): pure rule that builds the record summary from stored data.
- **calm.ts** (`.../lib/calm.ts`): pure rules. `matchAction` picks an action from feeling and strength. `whatHelps` counts how often each action left the person better. Also holds the schemas for calm moments.
- **store.ts and inner-store.ts** (`.../lib/`, server-only): read and update the two stored lists for one person.
- **actions/inner.ts** (server actions): save a calm moment, and record a drill.
- **types.ts** (`.../types.ts`): feeling families, strength labels, and the check-in schema.
- **safety.ts and helplines.ts** (`.../lib/`): a small word check for danger, and the crisis-line list.

## Server and browser split

- The page and the record are built on the server, so the person sees their saved record in the first paint.
- The chips, the timer and the matched action run in the browser. Their only contact with the server is the save action.
- The server-only modules import `server-only`, so they cannot be pulled into browser code.
- Why it matters: the record is always what was saved, not what the browser remembers. A save that fails leaves the person's choice on screen and shows an error.

## Request path

```
Front page → validateIdentity → readInner + readCheckIns → feelRecord → YourRecord
Matched action → saveMomentAction → validateIdentity → zod check → updateInner → recordActivity
Stressed or wait drill → recordDrillAction → validateIdentity → recordActivity
```

## Connections to other apps

- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): each saved calm moment adds one entry labelled "Two-minute calm", and each saved note adds one labelled "Weekly noticing". Saved ratings and bounce-backs add none. The label is neutral and never contains the person's own words.
- **Everyday Conversations** (`/communicate/everyday-talk`): linked from the page. It is a separate app that calls the model.
- **Stressed now, Pause and Reframe, Wait ten minutes, Bounce back, Emotion check-in, Feeling patterns**: each is a separate route under `/personal/feel/`, with its own folder. They use the same stores.
- **Shared gym exercises**: the twelve exercise cards come from `webui/src/features/gym/feel/exercises.ts`, via `AppHub`.

## AI and external calls

- Feel's front page and its own tools do not call a model. Searching `webui/src/features/gym/feel` for model calls finds only `actions/talk.ts`, which belongs to the conversation tools at `/communicate/everyday-talk`.
- No outside service is called from these pages. The crisis-line list is static text; its numbers are in `helplines.ts` and are shown as `tel:` links.
- Personal data is involved: feelings, strength ratings, triggers, needs and notes are stored per account. **eu-compliance-review applies** (retention, access and deletion of these records).

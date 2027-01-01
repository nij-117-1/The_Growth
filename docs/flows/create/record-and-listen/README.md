# Record and listen

## Summary

Record and listen lets the person sing or play into the microphone, then hear the take back. Each take is kept in this browser only. Nothing is uploaded: the recording never leaves the device. The screen can play a starting note so the person can sing it back, shows a level bar and a timer while recording, and lets the person compare their first take with their latest. Each take also adds a practice result, so the Music plan can count "sing or play" as done for the day. The practice result holds no sound.

In the catalogue it sits in the Create category, in the **Tools** group, with the one-line purpose "Sing or play, then hear yourself. Nothing is uploaded." (`docs/APP_CATALOGUE.md`, section "## Create (14)").

Terms used in this document:

- **Take**: one recording, from pressing Record to pressing Stop (or the 3-minute limit).
- **First take**: the oldest take kept in this browser for the person.
- **Latest take**: the newest take.
- **Starting note**: a reference tone the person hears before singing back.
- **Browser storage**: the copy kept in this browser's own database (IndexedDB), named "studio-takes".
- **Practice result**: the small record saved to the person's practice log when a take ends. It has no sound in it.

## Where it is reached

- **Navigation board**: Create, **Tools** group, "Record and listen".
- **Studio page**: Craft Studios, then Music (`/create/studio/music`), under "Music tools". The card text is "Record yourself and compare with your first take."
- **Music plan**: the "Sing or play" step on the Music studio page links to this tool (`/create/studio/recorder`). The step's button "I did it" on that page saves a practice result without a recording (see Sub-apps).
- **Mind Gym page**: `/gym` lists the studio tools as drills. The drill links to `/create/studio/recorder`.
- **URL**: `/create/studio/recorder`. The page file is `webui/src/app/(authenticated)/create/studio/recorder/page.tsx`.
- **Redirect from an old address**: `/gym/studio/recorder` moves permanently to `/create/studio/recorder` (rule `/gym/studio/:path*` in `webui/next.config.ts`).
- **Back link**: "← Music", to `/create/studio/music`.

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs**: None.
- **Compare**: a section that appears when there are at least two takes. It plays the first take and the latest take side by side. It is part of this screen, not a separate tool.
- **"I did it" on the Music page**: not part of this tool. It is a button on the Music studio page's plan card that saves the same kind of practice result as a take, without recording anything. It is described in `data.md`.

## Access

- **Login**: required. The Create layout (`webui/src/app/(authenticated)/create/layout.tsx`) calls `validateIdentity()`.
- **Server-side check**: `readStudioResults()` (`webui/src/features/gym/studio/data.ts`) calls `validateIdentity()` and passes the person's username to the screen. The username owns each take in the browser. The save action `logStudioAction` (`webui/src/features/gym/studio/actions.ts`) calls `validateIdentity()` again.
- **Browser permission**: the browser asks for microphone access the first time Record is pressed. If it is refused, the screen says so.
- **Other roles**: no extra role check.

## Exits and outcomes

- **Back link**: "← Music" returns to the Music studio page. Leaving during a recording releases the microphone and discards that take: it is not kept and no practice result is saved for it (see `flow.md`).
- **Delete**: removes one take from this browser.
- **Nothing is uploaded**: no take leaves the device.

## Architecture and design summary

- **Parts**: a server page that reads the person's name and results, and a client component that records, keeps the takes in the browser's database, and plays them back. Details are in `architecture.md`.
- **Screens**: a record card with the large Record button and the level bar, a starting-note card, the compare card, and the list of takes. Layout and patterns are in `design.md`.
- **Stored data**: one practice-log entry and one activity-log entry per take, and the takes themselves in the browser only. Fields are in `data.md`.
- **Pages and steps**: in `flow.md`.
- **What is built and what is not**: in `requirements.md`.

## Open questions

- Recordings stay in this browser. Signing out does not delete them; they are hidden from a different person by the owner check, but they remain on the device until the person deletes them or clears browser data. This was read from `takes.ts` and `Recorder.tsx`; it was not tested.
- The practice result is saved when a take ends, before the take is written to the browser's database. If the browser-side save then fails, the practice result still exists without a take.
- Whether "nothing is uploaded" holds at the network level was checked by reading the code only. The save action receives only the activity name, 0, and 0. Network traffic was not inspected.
- The unit tests `webui/src/app/(authenticated)/create/studio/recorder/takes.test.ts` and `webui/src/features/gym/studio/lib/recorder-meter.test.ts` were not run.
- Not checked: recording quality on real devices, and how the browser's microphone permission behaves on phones.

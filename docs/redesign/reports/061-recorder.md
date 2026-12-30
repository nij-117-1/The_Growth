# 061 Record and listen (/create/studio/recorder)

Status: done. Owner-approved direct edit, design-lab adopted (comment at top of `Recorder.tsx`).

## Goal
Sing or play something, hear yourself back, and see whether you are improving by comparing the latest take with the first. Nothing is uploaded; recordings stay in the browser (IndexedDB, per signed-in person).

Is it achieving it: Partly. Recording and playback worked, but the Record action sat below six reference-note buttons on phones, nothing showed that the microphone was picking up sound, and the first take was only a label in a list.

## What was wrong
- Record was not the first thing on a phone; reference notes came first.
- No sign the mic was live, so a silent take could only be found by playing it back.
- No elapsed time or limit shown while recording.
- Comparing takes meant scrolling a list and guessing which was which.
- Empty state said what to do, but gave no concrete example.

## What changed
- Record card first: large Record/Stop button, elapsed time "0:12 of 3:00", a live level bar.
- Quiet-input warning after 5 seconds of near silence ("No sound yet. Check that this is the microphone you are using..."), in the status line.
- After a take is kept: "Saved in this browser. Listen back below." (status line).
- Starting notes moved to a compact card below Record ("Starting note"; side by side with the heading on desktop, stacked on phones). Same six notes, same behaviour.
- Compare panel appears with 2+ takes: first take and latest, labelled, side by side on desktop.
- Empty state adds a real example: "sing the first line of a song you know, or play a scale, then press Stop."
- New pure helpers in `features/gym/studio/lib/recorder-meter.ts` (inputLevel, formatElapsed, silentSoFar) with `recorder-meter.test.ts`.
- Unchanged: storage format, takes API (`lib/takes.ts`), per-person scoping, two-tap delete, 20-take limit, 3-minute cap, results logging, all error messages.
- Spec `create-studio-recorder.spec.ts`: one added assertion for the example line and no Compare panel when empty.

## Verified
- `npx tsc --noEmit -p .` in webui: exit 0 (whole project clean).
- `recorder-meter.test.ts`: 8 of 8 pass (plain jiti command).
- `takes.test.ts`: 4 of 4 pass, but only with an alias option (see below).
- Playwright `create-studio-recorder.spec.ts` on the QA server: 5 of 5 pass, run twice (before and after the added assertion).
- QA account qa061, fake microphone (Chromium fake-device flags, own script): Record starts, the level bar moves, the timer counts, Stop saves, the notice shows, a second take shows the Compare panel with both players, no console errors.
- Screenshots (QA server): empty and filled, desktop 1366 and phone 390, light and dark. No sideways overflow at either width. Looked at each.

## Not verified
- Real microphone and real voice levels: the fake device is a loud tone, so the bar reads full. The 0.25 scaling (rms x 4) was chosen by reading, not tested with speech.
- The quiet-input warning on screen (its rule is unit-tested; the fake mic never stays silent).
- Keyboard walk-through and screen-reader reading of the live status and timer (the timer is aria-hidden on purpose; only the status line is announced on change).
- Reduced motion: the bar only changes width, with no transition; nothing else animates.
- Contrast of white text on the brand green (known open decision, see 001). The Record button uses the same colour.
- Delete on a phone with a real touch device; Delete and the two-tap flow are unchanged.

## Shared requests
None.

## Notes for the owner
- `takes.test.ts` does not run with the plain jiti command: it imports `@/...` and jiti does not resolve the alias. It runs with `require('jiti')(cwd, { alias: { '@': <cwd>/src } })`. Not changed here; a shared runner fix would help all the lib tests.
- Not edited: `docs/redesign/PROGRESS.md` (the coordinator marks 061 done).

## Open decision for the owner
- Whether the level meter should show a "too loud" warning as well (clipping). Not built; the current bar simply fills.

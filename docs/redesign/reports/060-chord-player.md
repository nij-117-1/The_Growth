# 060 Chord and tune player (/create/studio/chord-player)

Goal: a musician types a chord line or a tune, hears it, and practises it along with an instrument. Partly achieved before: playback worked, but the page was a text line with no sense of where playback was.

## What was wrong
- Nothing showed which chord was sounding. Playback could not be followed.
- Chord names gave no notes, so a chord could not be checked by eye or ear on its own.
- No way to loop a progression while playing along.
- Clear was final: no way back to the line.
- An empty line gave no example to start from.
- Speed label sat beside Play and the row looked misaligned on desktop (fixed).

## What changed
- Progression strip: each chord or note is a block with its name and note names (for example "Am" with "A C E"). The block that is sounding gets `aria-current="step"` and a filled style.
- Tap a block to hear that chord or note alone.
- Repeat checkbox loops the progression. The next pass is booked halfway through the current one, so there is no gap.
- Clear keeps the old line; Put back restores it (the line is restored in the mode it came from).
- Empty line shows examples: Pop, Minor, Jazz, Blues for chords; Mary had a little lamb and Ode to Joy for a tune.
- Enter in the text field plays.
- "Plays in your browser. Nothing is sent anywhere." is shown in the progression panel.
- Control rows: Speed on its own line; Play and Repeat together.
- Kept: typed input, chord pad, Chords/A tune switch, Speed choices, Play/Stop toggle, Skipped message, error alert, back link, heading and blurb.
- Removed: nothing.
- New `features/gym/studio/lib/progression.ts` (examples, note names, pass length) with `progression.test.ts`.
- `parse.test.ts` in the route folder used the `@/` alias, which plain jiti cannot resolve, so it never ran. It now uses a relative import and passes (5 tests).
- Spec: waits for network idle before Play (the dev server was still rendering, so the click was lost); the skipped-words check now filters the status by text, because the Next dev "Rendering..." indicator also has role status; four new tests for examples and Put back, tap-to-hear highlight, and Repeat.

## Verified
- `tsc --noEmit`: no errors in the whole webui tree at the time of the check.
- `node:test`: progression tests 3 of 3, parse tests 5 of 5.
- Playwright spec `create-studio-chord-player.spec.ts` on the QA server: 11 of 11 pass (signs in as the spec's own account `e2e070`, not qa060).
- Scripted QA as qa060 at 1366 wide: highlight moves Hear C, Am, F, G during playback; tapping a block lights it for about 1 second; Repeat keeps playing past the end of one pass; Clear, Put back and the Jazz example work; Enter starts playback; an unknown word shows the Skipped message.
- Screenshots at 1366 and 390 wide, light and dark: no sideways scrolling; no console errors; chord blocks wrap on phone; empty state with examples checked on both widths.
- Keyboard focus ring shows on the blocks and buttons (probed on one button).

## Not verified
- Sound itself: I could not listen to the output, so tone and timing are checked only by the schedule logic and the highlight timing.
- Screen reader announcements (the highlight uses aria-current only, with no live region, on purpose).
- Real phone and real touch: checked with Playwright device emulation only.
- Long lines near the 300 character limit and many chords (64 max) at phone width.

## Shared requests
None.

## Open decisions for the owner
- The active block and the Play button use the brand green with white text, which is the same contrast question as in 001 (about 3:1 by estimate, not measured). Darkening `--primary` would fix it everywhere.
- The spec signs in as `e2e070`, as the other specs do. If the team wants the QA account `qa060` in the spec, that is a one-line change.
- PROGRESS.md still shows 060 as running; I did not edit that shared file.

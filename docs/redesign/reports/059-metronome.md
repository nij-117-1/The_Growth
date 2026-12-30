# 059 Metronome: /create/studio/metronome

Goal: a player sets a tempo and starts practising with a steady click, and can tell at a glance where they are in the bar and when a silent bar has started.

Goal check (design-lab): partly. Start, speed, beats per bar and silent bars all worked, but the screen was a bare slider with Start at the bottom. Nothing showed the beat, the bar, or that a silent bar had begun, so the silent-bar drill depended on hearing alone.

## What was wrong
- No visible beat: the click was sound only, so nothing showed which beat or bar was playing.
- Silent bars were invisible: the player could not tell whether the click was off or they had missed it.
- Start sat at the bottom of the card, below the settings.
- Speed changed only by a slider, which is fiddly on a phone.
- Tempo had no name, so 80 beats a minute meant nothing to a beginner.

## What changed
- Beat row: numbered beats (1 to the chosen beats per bar). The sounding beat lights up. During a silent bar the row turns to dashed outlines.
- Status line (role status): "Press Start to hear the click.", "Keep with the click." or "Silent bar: keep the beat yourself." It changes only when the state changes, so a screen reader is not spammed each beat.
- Bar number shown under the beat row.
- Start/Stop moved to the top of the card, beside the beat row, at 48px tall. Stop uses the same button.
- Speed: −5, −1, +1, +5 buttons (44px) either side of the readout, with the slider kept. Readout shows the tempo name and a plain gloss (Andante, walking pace).
- Hint under Silent bars explaining what drops out.
- Layout: two columns at 640px and up (display left, settings right); one column on phones with Start near the top.
- Pure logic in `metronome.ts`: `clampBpm`, `tempoName`, `MIN_BPM`, `MAX_BPM`, with tests in `metronome.test.ts` (8 tests pass).
- Kept: every control, labels, the 40 to 208 range, the audio scheduling, the no-sound error alert, and the existing spec's selectors.
- Adopted-design comment added at the top of `Metronome.tsx`.

## Verified
- Screenshots at 1366 and 390, light and dark, before and after: no sideways scrolling, no console errors.
- Running states driven in QA with a script: playing shows "Keep with the click.", bar 2 with "Every 2nd bar" shows the silent message, Stop returns to Start. Checked at both widths.
- Playwright `create-studio-metronome.spec.ts`: 5 of 5 pass (run with `E2E_BASE_URL=http://127.0.0.1:8120`). The spec signs in as `e2e076` as it was written, not `qa059`.
- Unit tests: `node /tmp/opencode/run-test.cjs src/features/gym/studio/lib/metronome.test.ts`: 8 of 8 pass.
- `npx tsc --noEmit -p .`: zero errors in the whole webui tree at the time of the last run.

## Not verified
- Real sound and timing: headless browser, so the audio clock was not heard or measured. Long runs and background-tab behaviour are untested.
- Screen reader and a full keyboard walk-through. Focus rings come from `Button` and `Choices` but were not checked on screen.
- Tablet width (768 to 1024) was not screenshot.
- The `−5`, `−1`, `+1`, `+5` buttons have no spec test yet.

## Shared requests
- None. `Choices.tsx` (in `features/gym/studio/components`, used by other studio tools) was left alone; the page uses it unchanged.

## Open decision for the owner
- The lit beat is white text on the primary green. This is the same contrast question as report 001 (about 3:1, below 4.5:1). Fixing `--primary` would fix it here too. Left as is.
- Speed presets (for example 60, 80, 120) and tap tempo were considered and not built, to keep this run to changes that matter.

# 111 Pause and Reframe (/personal/feel/pause)

## Goal
Someone in a strong moment takes one or two minutes to slow down, then looks at the moment again, and can see whether it helped over time.

Today: Partly. The breathing timer worked and was clear. But the saved record never held how strong the feeling was (before and after were always empty), nothing showed progress, the reframe step was one dead-end link, and the help panel sat above the title.

## Ideas (inventor)
Roughly fifteen rough ideas. Three directions that differ in kind:
- Sharp (built): ask how strong the feeling is before and after, save both, and read the change back ("Strong to Mild, better").
- New way (not built): name the feeling first, breathe, then answer one reframe question on the same screen. Needs a per-moment prompt and a new stored field, too much for this run.
- Moonshot (not built, untested): spoken breath cues with the browser's speech API for eyes-closed use.

## What was wrong
- Saves sent no strength, so the record could not show change.
- Timer labels were cryptic ("4 · 60 seconds to go"); the phase words sat inside the circle.
- A failed save reset the choice, so the person had to pick again.
- The finished state had one "Saved." line and one link.
- The help panel came before the title.

## What changed
- Optional "How strong is the feeling right now?" before starting; "How strong is it now?" after. Both save into the existing `before` and `after` fields. The stored format is unchanged.
- Phase words, seconds left in the breath and in the pause, and a progress bar. The timer reads the clock, so a throttled background tab still ends on time.
- Done: strength, then Better, Same or Worse, which saves. Success says what was saved and offers Breathe again, See it another way, and See what helps me.
- Failed save: the answers stay, a plain message shows (role alert), and "Try saving again" is offered.
- "Your pauses" card: count, how many ended better, the last three, and an empty state with an example.
- Help panel moved below the main action. Still present, same content.
- Phone: the five strength choices form a three-column grid.
- Phase words moved from inside the circle to the card. Measured contrast of white on the dark-mode accent circle was 2.36:1 (fails AA); on the card it is about 10:1.

Removed or merged: nothing removed. "Now see it another way" is now "See it another way". "Saved." is now "Saved to your record: ...". The page no longer uses the shared BackToFeel (it still exists for other pages); it has its own back link to /personal/feel.

Files: Breathing.tsx (rewritten, adopted-design comment), pause/page.tsx (reads saved moments on the server), new components/PauseRecord.tsx, new lib/pause.ts and lib/pause.test.ts, test_setup/e2e/specs/personal-feel-pause.spec.ts (updated labels, two new tests).

## Verified
- `npx tsc --noEmit -p .` in webui: 0 errors.
- `lib/pause.test.ts` (node:test): 4 of 4 pass.
- Playwright personal-feel-pause.spec.ts on QA (8120): 7 tests. Full file passed in 2 of 3 runs. In the failing run, the strength test stayed on "Saving…" under the fake clock. It passed 3 of 3 when run alone and in the next full run. Cause not confirmed; likely the fake clock, not the page.
- QA screenshots (account qa111) at 1366 and 390, light and dark: idle, running, done, error, saved, record. No sideways overflow. Only console error was the 500 I simulated.
- Fake data: about 10 "Strong to Mild" pauses saved to qa111 for the filled-state checks.

## Not verified
- Screen reader, keyboard-only walk-through, reduced motion on a real device.
- Timer behaviour in a real background or locked-phone tab.
- Real user data (not touched).
- Contrast of white text on the selected chip (brand green). Inherited from the shared Chip and globals, not measured. Same open question as 001.

## Shared requests
None needed.

## Open decisions for the owner
- Whether the strength questions should stay optional (current) or be required.
- Whether a per-pause reframe prompt should be added (needs a new stored field).
- Whether the record should also show on the Feel front page.

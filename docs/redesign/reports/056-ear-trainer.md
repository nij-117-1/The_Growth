# 056 Ear trainer: /create/studio/ear-trainer

Goal: help a person hear the gap between notes and chords, and see that they are getting better. The page should make the next step obvious: start a round, answer ten sounds, read what was missed, and go again.

## Was the page achieving it?
Partly. It let people play and answer, and it saved results. But it had no end, so nothing told a person they had finished something. The empty progress line ("Answer a few to set your starting point") gave no example. "Turn your sound on." sat where a score should be. Before the first press every answer was greyed out with nothing explaining why. On desktop the single narrow column left most of the screen empty. On phones the answer grid left "Same" alone on its own row.

## What changed
- Practice runs in rounds of ten, the same size as the daily ear target on the music plan. A round ends with "N of 10 right", the sounds missed (with counts), and two next steps: start another round, or back to the music plan.
- Desktop (1024 and up): the question sits beside a "This round" panel. The panel shows round progress, right so far, today's answers in this practice, the 7-day trend, and the weakest sounds. The page is wide now (`ToolFrame wide` in `page.tsx`).
- After each answer, a 13-step ruler shows the gap in semitones ("5 semitones up"). Chords list their notes instead.
- Keys: 1 to the number of answers picks that answer; Space plays again, or goes on after an answer. Shown as a hint on desktop only.
- Empty state in the panel with a real example (a Perfect 5th is 7 semitones, the start of "Twinkle, Twinkle, Little Star").
- The answer grid is three columns for three choices, so no orphan button on phones.
- Behaviour change: the old endless mode is gone. Practice is now rounds of ten. Each answer still saves one result in the same format, so past results still count.
- Kept as they were: the five practice modes, the Meet the sounds first list, weak-sound focus, the `?mode=` link, Web Audio, error messages, and the saved result format.

## Files
- `features/gym/studio/components/EarTrainer.tsx` (rewritten; "Adopted design" comment at the top)
- `features/gym/studio/lib/ear-round.ts` (new, pure: round size, summary, key map, signed semitone span)
- `features/gym/studio/lib/ear-round.test.ts` (new, 5 tests, `node:test`)
- `app/(authenticated)/create/studio/ear-trainer/page.tsx` (`wide`)
- `app/(authenticated)/create/studio/ear-trainer/ear-trainer.test.ts`: the import now uses a relative path. The `@/` alias does not resolve under the documented jiti command, so the file could not run. Its 4 tests pass.
- `test_setup/e2e/specs/create-studio-ear-trainer.spec.ts` (updated: 9 tests)

## Verified
- Type check: `npx tsc --noEmit -p .` reports 0 errors in the whole project.
- Unit tests: ear-round 5 of 5; ear-trainer route tests 4 of 4.
- Playwright spec on the QA server: 9 of 9 pass.
- Full rounds driven by script at 1366 (keys) and 390 (taps): round, reveal, summary. No console errors, no sideways overflow.
- Chord reveal shows the notes.
- Screenshots at 1366 and 390, light and dark: idle, mid-round reveal, summary. Read and checked.

## Not verified
- Actual sound. The QA browser is headless, so I checked that the code runs, not what it sounds like.
- Screen reader and a full keyboard walk-through beyond the keys above.
- Contrast of the greyed disabled answers (they are disabled on purpose, as before).
- Filled history at larger volumes (the QA account had about 20 answers).

## Shared requests
None.

## Open decision for the owner
Should the endless practice mode come back as an option next to rounds of ten? I removed it to make the round the main action. It is a small change to add back if you want both.

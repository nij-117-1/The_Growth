# 039 Numbers by Ear (/linguistic/numbers)

Goal: hear a number, price, time, date or phone number in the target language, type what was heard, and see how it went and what to fix. Optional AI reference beside it. Users: language learners who practise listening with a browser voice.

Today (from screenshots and code): Partly. The drill works, but a round gave only a running "x of 5 right" at the end. A miss showed the right answer and nothing else, so the learner did not hear the right form. The start card was one sentence with no real example. Nothing showed which question of the five they were on beyond a text line.

## What changed
- Round progress: a five-step strip (right, not right, this question, not asked) plus "n right so far". Each step has screen-reader text.
- Miss feedback: "Not quite. It was X. You typed Y." The right form is spoken again, more slowly.
- End of round: "You got n of 5 right", then a "Review the n you missed" list with the typed answer and a Hear button for each, then "Another round".
- Start card: a "Hear the example" button (browser voice) and "Then type 42" in place of a sentence. The example is fixed and is never asked in a round.
- Check button: a short hint when the answer is still empty.
- Page component: adopted-design comment added at the top. Page copy and structure unchanged.
- Practice recording and mistake recording are unchanged (mistakes are still saved; the review list is only on screen).
- New pure logic: `lib/round.ts` (steps, right count, misses) with `round.test.ts` (4 tests). `values.ts` gained `exampleValue` and `EXAMPLE_ANSWER`.
- Review "Hear" buttons use the browser voice only (not the shared ListenButton), so the drill's "nothing is sent" line stays true.

No features removed. Kind choice, Play again, Slower, the reference and the language pair stay as they were.

## Verified
- Unit tests (node:test): round.test.ts 4 pass; numbers.test.ts 5 pass; rules.test.ts 15 pass.
- TypeScript: `npx tsc --noEmit -p .` shows no errors in `features/linguistic/numbers` or the route.
- Playwright `linguistic-numbers.spec.ts` on the QA server: 4 of 4 pass (no change needed; the spec account has no pair).
- QA account qa039 with a fake Japanese A2 pair (`/tmp/opencode/qa/data/user-data/qa039/language-profiles.json`). Walked a full round of five wrong answers at 1366 and 390, light and dark: start card, mid-round, miss feedback, round end with review open. No sideways scrolling; no console errors.
- Screenshots read: start, mid, miss, finished at both widths; dark desktop miss state.

## Not verified
- Real voices. The QA browser has no Japanese voice, so the drill showed its start card and the "no sound" hint, but no speech was heard. Timing of the miss replay is not checked by ear.
- Right answers, correct-typing paths for each kind (time, date, price, phone) on screen. Covered by existing unit tests for the checker, not by a browser run.
- Keyboard walk-through and a screen reader pass. Focus moves to Next after a check, as before.
- Contrast of the progress strip colours was not measured. The "todo" segments are light on the light card; they are decorative, and the text beside them carries the meaning.
- The AI reference was not exercised (QA model keys are dummy).

## Not done (kept scope)
- No saved history across rounds. The data to show it exists only in the practice and mistake stores; reading it back needs a shared change.
- Changing the kind mid-round resets the round without warning (as before).

## Shared requests
None.

## Open decision for the owner
Should the review list also offer "Practise only these" (a round of the missed kinds)? It needs a small new mode in the drill; I left it out to keep this change small.

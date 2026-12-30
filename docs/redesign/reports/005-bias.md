# 005 Bias Trainer (/think/bias)

## Goal
Help a person notice a thinking bias in their own answer, and see over time which ones still catch them.

## What was wrong
The page said "compare your gut answer with the rational one" but never asked for an answer. The trap and the analysis appeared with the scenario (analysis open by default), the bias name was on top, and nothing was kept. Without a model there was nothing to do.

## What changed
- One stage: set up, answer, reveal. The explanation is shown only after "Lock in and reveal". "Reveal without answering" is still there and is not recorded.
- Before the reveal you can say how sure you are and, with "Surprise me", name the bias.
- After the reveal: your answer beside the trap, then your own verdict (got me / saw through it).
- "Your record": per-bias results, a suggestion of what to practise next, past rounds to reopen or delete (two taps).
- Five written examples, one per bias, playable with no model and nothing sent.
- The prompt now tells the model not to name the bias or hint at the answer in the scenario.
- The field is read-only until the page is ready. Early typing was being merged with the default "Trading".

Replaced or removed: the bias dropdown is now chips; "Regenerate" is now "Next scenario"; the shared two-column shell and spoiler panels are gone; the heading is "Bias Trainer", matching the navigation. Copy, download, reset and clear draft remain. The unused `lib/options.ts` was deleted.

## Data
Rounds are saved per user in `user-data/<user>/practice.bias-record.json`, tagged with the active subject, newest 100 per subject. Rounds played before any subject exists are untagged and move to the first subject. Gut answers are not sent to the model. The old draft key and old saved results still load.

## Verified
- TypeScript and lint clean for the feature. Unit tests pass (record, types, schema, action input checks).
- Spec: 7 of 7 pass on the QA server.
- Screenshots at 1366 and 390, light and dark: set up, model error, answering, reveal, past round, empty-answer error. No sideways overflow or console errors.
- In the browser: draft answer survives reload, delete works, an old-format result opens.

## Not verified
- A real AI scenario (QA has dummy keys): the loading box, "Stop waiting", and whether the model keeps the bias unnamed.
- Switching between subjects in the browser (covered by unit tests only).
- Screen reader use, a full keyboard pass, and contrast measurement.

## Shared requests
- `usePersistedForm` with `register`: text typed before hydration is joined to the default value. Other tools using it are probably affected (not checked). Worth fixing in the shared hook or fields.

## Open decisions
- There are only five written examples, so they repeat quickly, and they count in the record. Say if they should be left out of it or if more are wanted.

# 035 Sentence Patterns (/linguistic/patterns)

Goal: a learner picks a useful sentence pattern, swaps words in a short drill, then moves on to the next pattern. Is today's page achieving it? Partly. The first step is a blank optional box, the drill sits under the pattern card and three examples (so on a phone the main action is off screen), and a finished drill offers only "Drill again", so the loop stops.

## What was wrong
- The empty form began with a blank text box: nothing to tap to start.
- On phones the drill (the main action) came after the pattern card and the examples.
- A finished drill had no next step except repeating the same sentences.
- The loading text did not say which language was being prepared.
- Result cards had about 48px of empty space above their content (stacked padding).

## What changed
- Five one-tap starters ("Ask for something", "Say what I like", "Ask where something is", "Ask for the bill", "Say sorry or thank you") under the box, shown before a result. A tap fills the box so the user sees what was asked, then runs the same request. Disabled until a language pair is chosen. Data in `lib/starters.ts`.
- Result order: pattern, then "Your turn", then examples.
- Finished drill: "Next pattern" (asks the model for a new pattern on the same topic; disabled without a pair), "Drill again", and "The sentences you missed go to your review." when any answer was not right.
- Loading text: "Preparing a pattern in <language>…".
- Tighter card padding on the result cards.
- `// Adopted design (design-lab, 2026-12-30)` comment at the top of `PatternPage.tsx`.
- Kept: all inputs, the saved-draft key, the mistake and practice recording, Listen buttons, the AI note, pair gating, "Give me a different pattern", the phone back button.
- Removed or merged: nothing.

## Verified
- `node:test`: `starters.test.ts` (2 pass), `answer.test.ts` (8 pass), `schema.test.ts` (7 pass).
- `npx tsc --noEmit -p .` from `webui/`: no `error TS` lines at all after my changes.
- Playwright `linguistic-patterns.spec.ts` against 127.0.0.1:8120, run from `The_Growth/test_setup`: 8 of 8 pass (one new test for the starters; the finished-drill test now also checks that Next pattern is disabled without a pair).
- QA screenshots (account qa035, fake saved draft): 1366 and 390 widths, light and dark. No sideways overflow, no console errors. Viewed: empty state with starters, starter error state (desktop; the typed topic is kept), loading state (phone), result (both widths), finished drill (both widths, dark too).

## Not verified
- Real model output: QA has dummy keys, so the result came from a seeded draft. The starter success path and the Next pattern success path were not run (only the error path and the disabled state).
- The phone error state was not captured (the screenshot caught loading).
- Keyboard walk-through, screen reader, and contrast were not measured.
- Once I ran the spec from `/home/coder/test2/test_setup`, a different directory from the repo. That run used an old copy of the spec and its results were discarded. The 8/8 result above is from the repo copy.
- QA data: I added `qa035/language-profiles.json` (English to Japanese, A2), copied from qa032, so the account has a pair.

## Shared requests
None.

## Open decisions for the owner
1. Inventor "new way" (not built): a pattern history per user, showing patterns practised and scores over time. Needs a new per-user store (with `withFileLock`) and a decision on its data format.
2. Inventor "moonshot" (not built): say the swapped sentence aloud and check it with speech recognition. Needs a decision on the browser speech API or a dependency (the brief forbids adding one without asking).
3. Starters run at once on tap. If you would rather they only fill the box, that is a one-line change in `startWith`.
4. Primary green contrast (from the foundation report) still applies to the Show pattern button.

# 055 Colour trainer (/create/studio/colour-trainer)

Goal: train the eye to match a colour by its hue, saturation and lightness, and to find the opposite hue. The person should know after each check why they were off, and see whether they are improving. Today's page achieves the drill but not the learning: it gives one score and a sentence of progress.

## What was wrong
- After "Check my match" the only feedback was a score out of 100 and the three numbers. Nothing said which slider was off, or by how much.
- The opposite answer said "Yes" or "Not quite" and did not show any hue numbers, so the rule was never shown.
- Progress was one grey line under the drill ("Last 7 days: 67%"). The empty state said "Try one to set your starting point" and gave no example.
- The slider values were not shown next to their labels; the hue value was only in the result line.
- Single narrow column on desktop (max 3xl), with the progress line far from the drill.

## What changed
- Desktop: the drill sits beside a "Your progress" panel (`FeaturePage` aside, which appears from the 56rem container width). Phone: the panel stacks below the drill.
- Header: back link and `PageHeader` (same title, description text and back target as before).
- Match: each slider shows its value (with ° or %). A "Reset sliders" button was added beside "Check my match". After a check, a status line gives the score and a word for it ("Close", "Not far off"), then one line per slider: right on, or how far past or short of the target, with the target and your numbers.
- Opposite: a line explains the rule (180° from the start hue). After an answer each option shows its hue, and the result gives the start hue and the opposite hue.
- Progress: for each drill, today's checks and average, then the last 7 days and the 7 days before. Empty state: a real example ("a score of 90 means the two colours look almost the same").
- Save failure and unreadable history use the shared `ErrorState` and a plain note.
- Saved data is unchanged: still one result per check (`colour.match` out of 100, `colour.opposite` 0 or 1).
- Removed: `ToolFrame` use on this page (the component is shared; not edited). `ProgressNote` is no longer used here (shared; not edited).
- New: `features/gym/studio/lib/colour-feedback.ts` (pure feedback and progress summary) with `colour-feedback.test.ts`.
- Adopted design comment added at the top of `ColourTrainer.tsx`.

## Verified
- `node:test`: `colour-feedback.test.ts` 8 of 8 pass; `colour.test.ts` and `results.test.ts` pass.
- `npx tsc --noEmit -p .` in webui: no errors.
- Screenshots at 1366 and 390, light and dark, before and after: no sideways scrolling; no console errors.
- Click-through on qa055 (filled state): a checked match with three feedback lines; an opposite answer (right and wrong); progress showing today and the last 7 days. Dark mode checked for the opposite result.
- Phone: "Next colour" is 44px tall after answering; no visible text button below 44px on this page.
- Playwright spec `test_setup/e2e/specs/create-studio-colour-trainer.spec.ts`: 8 of 8 pass on the QA server. It signs in as `e2e071` because the manifest assigns that account to this route. I did not change that. I added three tests: slider feedback, opposite hue numbers, progress panel. The progress test text is updated for the new wording.

## Not verified
- A screen reader walk-through and keyboard-only pass (the radio chips and sliders are native, so they should work; not tested).
- Colour contrast of the selected "Match a colour" chip and the white text on the primary green. This is the open decision from 001.
- Behaviour with a real model: this page does not use AI.
- `colour-trainer.test.ts` (existing) imports `@/…` and fails under the plain jiti command ("Cannot find module '@/…'"). I did not change it; it is the same plain-command limitation as the `server-only` tests.
- Swatch colours stay inline. They are exercise data, as before.

## Shared requests
None.

## Open decisions for the owner
- Whether the Match drill should show a live "closer or further" hint while the sliders move. I did not add it because it would make the drill easier; the owner may prefer it.
- Whether to keep the progress panel at the top of the phone page or put it under the drill as now.

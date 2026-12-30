# 091 Scoreboard /test-yourself/scores

Goal: someone with a goal (for example "Run 800 m at national level") logs a number, sees whether it is moving and how close it is to the target, and knows what to do next. Users: people tracking one or more numbers on their path.

Achieving it? Partly. Logging was quick and the chart, personal best and CSV export worked. The weak parts: no view of all measures at once, a change line that said "1 pieces higher" without saying better or worse, the target shown only as a sentence, and an empty state that did not show what the page would hold.

## What was wrong
- "Since last time" read "1 pieces higher" and never said whether that was better, which is what a person needs.
- Measure chips showed only the name, so the latest numbers were hidden until each measure was opened.
- Progress to a target was one text sentence with no visual.
- The no-path empty state named an example goal but showed no example of a filled scoreboard.

## What changed
- New `lib/compare.ts`: `describeChange` gives a signed amount ("+1 pieces", "−1.7 s", "+1.5 points") and a verdict (better, worse, same) that respects lower-is-better; `progressToTarget` gives 0 to 1 from the first result to the target, capped at both ends.
- `components/Scoreboard.tsx`: chips show "Latest <value>" (or "No results yet"); "Since last time" shows the signed change with "Better/Worse than last time" and "Since the first" when there are more than two results; a `role="progressbar"` meter with a visible percentage appears when a target is set. Old `compare` helper removed (its behaviour moved to `describeChange`).
- `test-yourself/scores/page.tsx`: the no-path state shows three steps and a labelled "Example only, not your data" card, with the existing "Make my path" button.
- Unchanged: all props, server actions, stored data format, delete two-tap, edit, CSV export, starters, measure form.
- Not removed or merged: no feature was dropped.
- Considered and not built: a forecast of when the target would be reached. A linear guess from a few results would mislead, so it was left out.

## Verified
- `lib/compare.test.ts`: 9 tests with `node:test`, all pass (direction for higher and lower, percent points, Same, progress at 0, 1, middle, capped, no target).
- `npx tsc --noEmit -p .` from `webui/`: 0 errors.
- QA account qa091 seeded through the UI (path from starter, "Pieces finished" with four results, then a target of 10). Screenshots at 1366 and 390, light and dark, before and after: no sideways overflow, no console errors. Progress 4 to 7 towards 10 shows 50% in text and bar.
- No-path empty state screenshotted at both widths (path file moved aside temporarily and restored; cmp confirmed).
- Spec `test_setup/e2e/specs/test-yourself-scores.spec.ts` (e2e308, QA server): 5 of 5 passed on rerun. I added one assertion that the pressed chip shows "Latest".

## Not verified
- First spec run had one failure in "with a path and no measures" (the goal line was not found, so the path was not present at that point). It passed on rerun. Cause not confirmed; likely the `isVisible()` check in `ensurePath`, which does not wait. Not changed.
- Keyboard walk-through and screen reader: not run. Focus rings were not checked in a screenshot.
- Lower-is-better measure in the UI (only the pure helper is tested). The `Same` and `Worse` states on screen.
- Reduced motion for the meter's width transition (CSS `motion-safe` only).
- Contrast of the "Latest" text on the pressed chip (muted text on muted fill) was judged by eye only.
- Real user data: none touched; all checks used qa091.

## QA data changes
- qa091 now has a path ("Run 800 m at national level", general starter), one measure "Pieces finished" with a target of 10 and four results. Left in place for other checks.

## Shared requests
None.

## Open decisions for the owner
- The phone order keeps "Add a result" above the measure's stats and chart, so the form is the first thing on a phone. Moving the numbers first would read better as a summary but delays the main action. Left as is.
- White text on the primary green contrast question from report 001 still applies; this page uses the same button.

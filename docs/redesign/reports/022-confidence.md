# 022 Confidence builder

Route: /communicate/confidence-builder (with /new and /[id]). Tabs: Task sets, History.

Goal: someone who wants to feel more confident gets one small real task now, does it, rates before and after, and sees the change. Today the page achieves it partly.

## What was wrong
- Starting one task took four steps across two pages: open a set, expand "How to do it", tap Start, then land back on home to rate.
- Home led with a list of sets, not the next action.
- History was a plain list of rows with no sense of change over time.
- The empty state gave steps but no real example card.
- Loading and set-load errors used ad-hoc text, not the shared blocks.

## Options considered
- Polish the existing list and tabs (rejected: still a list, same number of steps).
- Home as a loop: next step at the top, the round in place, sets as the library (chosen).
- A single timed "today" screen (rejected: adds a timer and more state for little gain).

## What changed
- Next step card at the top of home: the first unfinished task in the newest set, with one Start button. Starting rates in place, so there is no page change. Hidden while a round is open.
- Rule in `lib/next-step.ts`: a task counts as finished when an entry has the same area and title.
- After Save: "Your next step is right below", or "Get new tasks" when none are left. A new "all tried" state appears when every task in every set is finished.
- Tab "Progress" renamed "History", as the brief names it. Count kept.
- History rows: a five-step rating track (before in grey, after in green), hidden from screen readers because the sentence beside it says the same.
- History and task-set empty states: a real example ("Ask one question in your next team meeting").
- LoadingState and ErrorState (shared `states.tsx`) for loading and the set-load error. The set page loading uses LoadingState.
- Adopted design comment added to `ConfidenceBuilderPage.tsx`. Differs on purpose: home is a loop, not a list.
- Spec `communicate-confidence-builder.spec.ts` updated for the tab name.

Kept as they were: the custom header with its phone behaviour, the set page (its Start still goes to home), the create form, two-tap regenerate and delete, and the AI disclosure text.

Nothing was removed. Stored data formats are unchanged.

## Verified
- `npx tsc --noEmit -p .` from webui: exit 0, no errors.
- `node:test`: next-step (7 pass), log (15), normalise (13), validate (12), options (4).
- Playwright, 16 of 16 across the three confidence-builder specs, against the QA server.
- Browser run on qa022 at 390 wide: Start the next step, rate before, I did it, rate after, add a note, save. The banner and the next step card updated, the History row showed the note. No console errors, no sideways overflow.
- Error state on /new (no model in QA): the server's plain message shows, answers are kept, at 390 and 1366.
- Screenshots: empty home (light and dark, 1366 and 390), filled home (light at 1366 and 390, dark at 390), set page at 390, History at 390, with no sideways overflow.
- QA data: fake sets and history written to `/tmp/opencode/qa/data/user-data/qa022/`, then restored to the seed after the empty-state check. A file `activity-log.json` was created by the saved round.

## Not verified
- Filled home in dark at 1366: captured, not inspected.
- Edit note and Delete in History, and the set page's Start path: code unchanged there, not clicked.
- Regenerate tasks and its error state: needs a model.
- Keyboard walk-through and screen reader.
- Contrast of white on the primary green: the open decision from 001 applies.
- `store.test.ts`: fails under plain jiti with "Cannot find module '@/features/user-data/lib/user-data-store'". That is the `@/` alias, not `server-only`. The file is unchanged.

## Shared requests
None.

## Open decisions for the owner
- Confirm the rename from "Progress" to "History".
- The next step follows the newest set. Say if you would rather rotate across areas.
- Primary green contrast (see 001).

# 129 Promise Land (/tasks/promise-land)

## Goal
Help one person turn their bigger goals and promises into one step for today, and let them see they are making progress. Who: someone with a few vague aims who wants to know what to focus on now. What they should do: add an item in one step, draw one to focus on, mark it done or make it a task, and see how the list is moving.

## Is it achieving it
Partly. The add form, draw, filters, edit, two-tap delete and "Make a task" all work and have no sideways scroll at 390 or 1366. Gaps seen on the filled QA account (qa129, six fake items):
- Progress was a small bracket in the list heading ("4 open · 1 done this week"). Overdue items had no count at all.
- The draw card said nothing about how the draw works, so an empty hat looked like a dead end.
- After Mark done from the draw, the card went blank. Nothing confirmed it or pointed to the next draw.
- The empty list was a single generic sentence. A new user saw no example of what a list looks like.

## What changed
- New progress strip above the list: Open, Due or overdue (with "N overdue" in red), Done this week. Replaces the heading bracket.
- Draw card hint: "N open items in the hat. Overdue and due-today items come up more often." This is the existing weighting in `drawWeight`, now said aloud.
- After Mark done from the draw: a status line "Marked “…” done. N still in the hat. Draw again when you are ready." It clears on the next draw or Undo. The hint is replaced by it, so the count is not repeated.
- Empty list: the same heading and sentence, plus two greyed example rows marked aria-hidden, and "Examples only. Add your own above." Nothing is saved.
- New pure logic: `lib/progress.ts` (`summarizeProgress`) with `lib/progress.test.ts`. No change to the shared `lib/promises.ts`.
- New `components/ProgressStrip.tsx`.
- Adopted design comment added at the top of `PromiseLandPage.tsx`.
- Spec: empty-state test also checks the example note; a new test checks the strip labels and the Mark done note.
- Kept: props of existing components (except DrawHat gained `lastDone`), actions, stored data format, owner scoping, the draw, undo toast, two-tap delete, the redirect from /promise-land.

## Verified
- `npx tsc --noEmit -p .` from webui: 0 errors (whole project, at the time of the last run).
- `progress.test.ts`: 4 of 4 pass. `promises.test.ts` (existing): passes.
- QA screenshots at 1366 and 390, light and dark, empty and filled (qa129): no sideways scrolling, no console errors.
- Click flow on desk and phone (validation on empty add, draw, Mark done, success note, draw again clears the note): all pass.
- Empty state seen at both widths.

## Not verified
- Error state (a failing server action): not reproduced on the QA server. The existing `role="alert"` paths are unchanged.
- Screen reader and keyboard walk-through of the new strip and note. The strip is plain text in a labelled region; the note is `role="status"` inside the draw region.
- Reduced motion: unchanged from before (the draw animation is already behind `motion-safe`).
- Whether the phone list rows are too tall: actions still sit on their own line below the text (44px targets kept). Left as is.
- Playwright specs (`promise-land.spec.ts`, `tasks-promise-land.spec.ts`): NOT a clean pass. Run 1 (no retries): 9 passed, 6 failed. Run 2: 10 passed, 5 failed. Run 3 (retries 2) was cut off by the 1100 s limit with 20 failed, 3 passed. Most failures were sign-in timeouts (`not.toHaveURL(/login/)`) or an add that did not appear within 10 s, on a QA server shared by 8 agents and responding in 2 to 3 s. The server log showed the add click fired before hydration in some runs. I could not get the error details for run 3, and I did not confirm that these failures are not from my change. The new spec test (strip and Mark done note) has not been run.
- Test runner: the brief's plain `node -e "require('jiti')(process.cwd())(...)"` command does not resolve the `@/` alias. `progress.ts` imports `promises.ts`, which imports `@/features/tools/tasks/lib/ids`, so the plain command fails for `progress.test.ts`. The existing `promises.test.ts` fails the same way. `progress.test.ts` passes (4 of 4) with `require('jiti')(process.cwd(), {alias: {'@': process.cwd()+'/src'}})`.

## Shared requests
- Make the jiti test runner in `webui/AGENTS.md` resolve the `@/` alias (for example pass `{ alias: { '@': src } }`, or document the form that works). Without it, every test that reaches `promises.ts` fails with the plain command.

## Open decision for the owner
- Owner's earlier question on primary-green contrast (see 001) still applies. The success note uses `bg-muted`.
- Spec run needs a clean rerun on a less loaded QA server before this app is marked done.

## Re-run (2026-12-30)
- Accounts: `promise-land.spec.ts` and `tasks-promise-land.spec.ts` now sign in as qa129. They used e2e273 and e2e301, which do not exist on QA. Only the account name changed.
- `promise-land.spec.ts`: 8 of 8 pass. `tasks-promise-land.spec.ts`: 8 of 8 pass. Both on one worker, against 127.0.0.1:8120, on a less loaded server. The earlier sign-in timeouts did not recur.
- Spec fix (strip and Mark done test): with no other open item, the note says "Nothing else is open", not "still in the hat". The test now accepts either, draws until its own item comes up, and cleans up (unmark, then delete). The app is unchanged.
- `progress.test.ts`: 4 of 4. `promises.test.ts`: 25 of 25. Both with the alias form of the jiti command.
- `npx tsc --noEmit -p .` from webui: 0 errors.
- Screenshot qa129, phone light: empty state with the two example rows and "Examples only" note, no sideways scroll, no console errors. Desktop: no sideways scroll, no console errors.
- Not verified: the error state; keyboard and screen reader on the strip and note; the filled strip at phone width (qa129 has no items now, so the six-item state was not re-seen).
- Shared request still open: the jiti alias form in `webui/AGENTS.md`.

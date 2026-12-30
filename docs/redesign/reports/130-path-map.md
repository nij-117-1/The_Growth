# 130 Path map (/path/map, /path/map/new)

Status: partial. The design work is done and checked in light and dark at both widths. The Playwright run is not clean: the QA server caused sign-in and 60-second test timeouts (see below), so the specs are not a clean pass.

## Goal
A person with a goal sees their stages from today to the top, ticks what they have done, and knows the next thing to do. Setup gets them from a blank form to a first path.

## Does today's page achieve it?
Partly. Every stage was a closed-looking accordion with no clear next action, so the first step was hidden in the list. Progress was a line of text. The setup form had no real example to start from. The error boundary used the wrong prop (`retry`, where Next passes `reset`), so "Try again" could not work.

## What changed
- "Your next step" card at the top of the map: the next open checkpoint with a "Mark this done" button (the next one takes its place and keyboard focus stays put), or "Move to: <next stage>" once the stage is done. A progress bar sits beside it. The card replaces the old header line that counted ticks.
- Stages are a numbered trail with a rail: done (check and "Done" badge), here ("You are here", open), ahead (closed). Checkboxes inside stages are unchanged.
- The "Move to" button inside a stage was removed; the card now does this job. Nothing else was removed.
- Setup: "Not sure what to write? Start from an example" chips per field kind. A tap fills goal and field. Nothing is created.
- Side column: "Manage this path" groups edit details, draft again with AI, and delete. Sources stay visible.
- `PageHeader` on both pages (one title block); `LoadingState`-style skeleton shaped like the new layout.
- `error.tsx` uses the shared `ErrorState` and passes `reset`.
- New pure helpers in `map/lib/stages.ts`: `openCheckpoint`, `percentDone`. New `map/lib/examples.ts` (examples, kept out of the shared `PACKS` type).
- Adopted-design comment at the top of `MapView.tsx`.

## Verified
- Type check: no errors in `features/path/map` or `app/(authenticated)/path/map`. One unrelated error in `features/tools/counters` (another agent's work).
- `node:test`: `stages.test.ts` 7 of 7 pass (3 new tests).
- Screenshots (qa130, filled with fake data): 1366 and 390, light and dark. No sideways scrolling, no console errors on the final pass. One dev-only React warning appeared once on a recompile and did not come back in two runs or a direct console check.
- Flow on qa130: created a starter path, marked checkpoints done (counter 0, then 2, then 4 of 18), finished stage 1, used "Move to" (stage 2 became "You are here").
- Chip and delete checked in a browser on qa130: a chip fills goal and field and stays on the form; "Delete this path" shows "Path deleted." (after about 9.5 s on this server).
- Specs updated: `path-map.spec.ts` (new test: the next-step card ticks and the progress changes; it passed on the last run), `path-map-new.spec.ts` (new test: an example chip fills goal and field; it failed on sign-in in all three attempts, so it is not spec-verified yet).
- Last spec run (`--retries=2`, 25 results): most failures were sign-in (login still showing after 20 s) or the 60 s test timeout in the starter-template tests, which includes the slow delete cleanup. Not map errors as far as the logs show.

## Not verified
- The error and loading states were not seen on screen (no way to trigger them in QA without breaking the account).
- The AI draft and "Draft again with AI" are unchanged and could not run (QA model keys are dummy).
- Screen reader and a full keyboard walk-through were not run.
- Layout at 768 (tablet) was not checked.
- A clean spec pass. The starter-template tests are slow here (60 s limit, delete cleanup included).

## Shared requests
None. Uses `features/common/components/page-header` and `states.tsx` as they are.

## Notes for the owner
- `/path/coach/error.tsx` (app 131) has the same `retry` prop bug. Not edited here; it belongs to another app.
- Brand green with white text (the "Mark this done" button and the "Done" and "You are here" badges) is still under 4.5:1 (open decision from 001, `--primary`). The new "Your next step" label uses the foreground colour for this reason.
- Fake data left in qa130: two paths named "Open a small test bakery" (one from a first, failed attempt) and some ticks.

## Re-run (2026-12-30)
- Specs: accounts e2e236 and e2e237 are not on QA, so both specs now sign in as qa130. `path-map.spec.ts` 6 of 6 and `path-map-new.spec.ts` 8 of 8 pass (14 of 14, 1 worker, no retries). The chip test that failed on sign-in before now passes.
- `stages.test.ts`: 7 of 7 pass.
- Tablet (768 wide, light): no sideways overflow, stage trail and side column hold. Manage cards are tall with only a title; left as is.
- Error and loading states: read in code only. `error.tsx` passes `reset` and uses `ErrorState`; `loading.tsx` has `role="status"`. Not seen on screen.
- Not verified: tablet dark, AI draft (dummy keys), screen reader, full keyboard walk-through.

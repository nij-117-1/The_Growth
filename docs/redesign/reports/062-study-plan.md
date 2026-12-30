# 062 Study Plan: /learn/roadmap (+[id])

Status: done with open test flakiness (see Not verified).

## Goal
Give a learner a long-term path (roadmaps) and always show the next step. Who: a learner working through a master subject. What they need: "what do I do next, and how far am I?" The page achieved this only partly: the next step was a line of small text, and the main action ("Continue") sat in a sticky bar.

## What was wrong
- The next open point was shown only as "Next: …" text, with no milestone, so the person did not know what "done" meant.
- Continue (jump to the next point) and the per-point checkboxes were the only ways forward; there was no single "mark done" for the next step.
- The Roadmaps list had no cross-roadmap answer to "what now?".
- Each roadmap card had a decorative icon tile that took space and added nothing.
- Empty states were one line of text with no example.
- The phone bottom bar always rendered, even with nothing to show.

## What changed
- New `components/NextUpCard.tsx`: "Up next" with the point, "Part of …" for subpoints, the main point's milestone as "Done when", and one action. On a roadmap: Mark done and Go to it. On the list: Open roadmap. With nothing left: "Everything here is done" (or "No points yet").
- `RoadmapDetailPage.tsx`: the card sits above the progress bar. Mark done uses the existing `ops.toggle`, so undo and saving behave as before. The sticky bar shows the subject and progress only. Removed the Continue button (Go to it replaces it). The phone bottom bar renders only while saving, after a failed save, or with an undo notice. Empty main-point states now give an example.
- `RoadmapListPage.tsx`: one Next-step card across all roadmaps (most recently updated roadmap with an open point). Empty states use `EmptyState` with an example. The no-master-subject sentence is unchanged, so the What To Do Now spec still matches.
- `RoadmapCard.tsx`: icon tile removed. Delete sits in the top-right corner, 44px on phones. Title gets right padding so it does not run under the button.
- `lib/progress.ts`: `nextOpenNode` (path, title, main point title, milestone) and `pickNextUp`. Pure.
- `lib/next-up.test.ts`: 6 `node:test` cases. Pass.
- Adopted-design comments added to `RoadmapListPage` and `RoadmapDetailPage`.
- `test_setup/e2e/specs/learn-roadmap-id.spec.ts`: Continue assertions replaced with the Up next card. Added a Mark done test. Scoped the master-subject dialog's "Next" button (it matched the Next.js dev-tools button).

## Verified
- Type check: `npx tsc --noEmit -p .` exits 0 (whole webui, after the last edit).
- Unit tests: next-up 6/6, progress 5/5, tree 3/3, export 2/2 pass.
- Screenshots (qa062, 1366 and 390, light and dark): no sideways overflow, no console errors. Looked at: hub with roadmaps, hub empty, detail, all-done detail.
- Click-through on the QA server (desktop and phone): Mark done moves the card to the next point; the second Mark done shows "Everything here is done"; data persisted to `roadmaps.json`.
- Spec `learn-roadmap.spec.ts`: 5 of 5 passed in one run.
- Spec `learn-roadmap-id.spec.ts`: 7 of 8 passed in one run, and the one failure was a create timeout (see below). In later runs, timeouts on sign-in, dialog visibility and create navigation caused failures, as the QA server was busy with other agents.

## Not verified
- Keyboard walk-through and screen reader. Focus rings come from the shared Button.
- Filled Daily Plan and What To Do Now tabs (other apps, unchanged).
- Mind map with the new card (the Go to it action switches to the list first, as before).
- `lib/db.test.ts` does not run with the plain jiti command: `Cannot find module '@/lib/data-dir'`. This is the known alias issue, and I did not change `db.ts`.
- Contrast: white text on the primary green is the same as other apps (owner decision in 001-foundation).
- `learn-roadmap-id.spec.ts`: the create step timed out (20s URL wait) in several runs, while the same step passed in isolation. The QA dev server logged constant Fast Refresh rebuilds and slow POSTs during these runs. I could not confirm this is only load: the create still navigates correctly when I ran it alone.

## Behaviour changes to know about
- Removed: the Continue button, both on desktop and phone. Go to it (in the Up next card) does the same job: it expands the point and focuses its checkbox.
- The sticky bar no longer shows "Next: …" (the card shows it).
- The phone bottom bar appears only when needed.

## Shared requests
None.

## Open decisions for the owner
- Mark done on a main point ticks all of its subpoints (as the existing checkbox does). If you want a single-step "done" on the card, that needs a shared-behaviour decision.
- PROGRESS.md is not edited by this run (not in my file ownership). The line for 062 can be marked done by the coordinator.

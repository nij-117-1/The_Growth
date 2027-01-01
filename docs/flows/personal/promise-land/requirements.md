# Promise Land: requirements

Status key: **Built**, **Partial**, **Not built**, **Unknown**.

## Functional

- **PROMISE-LAND-FR-01: Add a goal or promise.** Built.
  - Acceptance: with text (1 to 300 characters after trimming), a type, and an optional due date, "Add" saves the item and the form clears. Empty text shows "Write what you are aiming for or promising."
  - Source: `components/PromiseForm.tsx`, `actions.ts` (`addPromise`, `addSchema`).
- **PROMISE-LAND-FR-02: Edit an item.** Built.
  - Acceptance: edit changes text, type and due date; completion state and creation time are kept. Esc or Cancel closes the form without saving.
  - Source: `components/PromiseEditForm.tsx`, `lib/promises.ts` (`applyPromiseEdit`).
- **PROMISE-LAND-FR-03: Mark done and not done.** Built.
  - Acceptance: tapping the round toggle sets or clears done and the completion date. Marking done shows an undo toast for 8 seconds.
  - Source: `PromiseList.tsx`, `PromiseLandPage.tsx` (`handleToggle`, `undoDone`), `lib/promises.ts` (`toggleComplete`).
- **PROMISE-LAND-FR-04: Delete with confirmation.** Built.
  - Acceptance: the first tap on Delete names the item; the second tap deletes it; Keep cancels.
  - Source: `PromiseList.tsx` (`PromiseRow`), `PromiseLandPage.tsx` (`handleDelete`).
- **PROMISE-LAND-FR-05: Order.** Built.
  - Acceptance: open items come first, then by due date (no date last), then by creation time. Done items sit in a collapsed "Done" section.
  - Source: `lib/promises.ts` (`sortPromises`), `PromiseList.tsx`.
- **PROMISE-LAND-FR-06: Filter by type.** Built.
  - Acceptance: "All", "Goals" and "Promises" change the visible rows only.
  - Source: `PromiseList.tsx`.
- **PROMISE-LAND-FR-07: Progress strip.** Built.
  - Acceptance: shows open count, due or overdue count (with overdue count), and done in the last seven days, including today.
  - Source: `components/ProgressStrip.tsx`, `lib/progress.ts` (`summarizeProgress`).
- **PROMISE-LAND-FR-08: Draw one open item.** Built.
  - Acceptance: "Draw one" picks one open item at random, weighted overdue 3, due today 2, other 1. "Not this one" leaves the current item out when more than one is open. With no open items the draw is disabled.
  - Source: `components/DrawHat.tsx`, `lib/promises.ts` (`drawWeight`, `drawRandomOpen`).
- **PROMISE-LAND-FR-09: Make a task for today.** Built.
  - Acceptance: "Add to Today" creates a task due today with priority 4 and a note naming the goal or promise. The toast "Added “…” to Today" offers "Open".
  - Source: `components/NextStepDialog.tsx`.
- **PROMISE-LAND-FR-10: Goals from My Path.** Built.
  - Acceptance: with an active path, the panel lists the path goal and open checkpoints; "Add as goal" adds one item of type goal; an item already in the list shows "In your list".
  - Source: `components/PathGoals.tsx`, `features/growth/lib/path-data.ts` (`loadPathOffer`).
- **PROMISE-LAND-FR-11: Due items on the Tasks page.** Built.
  - Acceptance: the Tasks page's Today view lists "Goals and promises due" with a link to this page. It can mark items done.
  - Source: `features/promise-land/components/TodayPromises.tsx`, `features/tools/tasks/components/TasksPage.tsx`.
- **PROMISE-LAND-FR-12: Summary screens read the list.** Built.
  - Acceptance: the Overview dashboard and the Today and Growth screens show counts from this list.
  - Source: `features/promise-land/lib/dashboard-data.ts` and its callers.
- **PROMISE-LAND-FR-13: No AI.** Built.
  - Acceptance: no model call is made by this app.
  - Source: files listed in `architecture.md`.

## Non-functional

- **PROMISE-LAND-NFR-01: Accessibility.** Built.
  - Acceptance: changes are announced through a polite status region; errors use `role="alert"`; the toggle and icon buttons have labels; focus returns to the Edit button after an edit closes.
  - Source: `PromiseLandPage.tsx`, `PromiseList.tsx`.
- **PROMISE-LAND-NFR-02: Owner only.** Built.
  - Acceptance: every action takes the owner from the session.
  - Source: `actions.ts`.
- **PROMISE-LAND-NFR-03: Reduced motion.** Built.
  - Acceptance: the draw animation uses `motion-safe:` and toggles use `motion-reduce:`.
  - Source: `DrawHat.tsx`, `PromiseList.tsx`.

## Open questions

- No item limit was found. Status Unknown.
- Dates for "done this week" use the UTC day of completion; due dates use the local day. Check before relying on the week count near midnight.
- Export inclusion not traced.

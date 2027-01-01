# Brain check-in: architecture

Whole-app context: [../../../webui/architecture.md](../../../webui/architecture.md).

## Parts

- **Page** `webui/src/app/(authenticated)/personal/brain-check-in/page.tsx` (server component): checks identity, reads the saved history, and renders the client component with it.
- **Check-in screen** `features/gym/check/components/CheckIn.tsx` (client): owns the run. It holds the current part, the scores so far, the run id and the save state.
- **Parts**: `MemoryParts.tsx` (word recall and digit span), `SpeedPart.tsx` (matching speed), `ReasoningPart.tsx` (reasoning). Each part reports one score back through `onDone`.
- **Results** `components/Results.tsx` (client): latest scores, comparison with the first and previous check-in, trend bars, history and the delete dialog.
- **Shared view helpers** `components/shared.tsx`: heading, flashing-item display, date formatting, a random seed.
- **Rules** `features/gym/check/lib/check.ts` (pure): item counts and timings, the word list, digit runs, span steps, the speed round, the reasoning items, scoring, trend and suggested date. Not stored.
- **Store** `features/gym/check/lib/store.ts` (server only): reads, appends (ignoring a repeated run id), and clears the history.
- **Actions** `features/gym/check/actions.ts` (`"use server"`): `saveCheckAction` and `deleteCheckHistoryAction`.
- **Shared libraries used on save**: `features/gym/practice/lib/store.ts` (`logPractice`) and `features/gym/progress/lib/store.ts` (`recordSession`, which writes the activity entry).
- **Shared puzzle generators**: `features/gym/think/lib/logic.ts`, `rng.ts`, `types.ts`, and `features/gym/think/components/FigureView.tsx` for figures in part 4.

## Server and browser split

- The four parts run in the browser, because they need timers and key presses. Nothing is saved until the run finishes.
- The browser sends the four scores (words, span, speed, reasoning) and a run id. The server checks every value again with a schema (ranges and that correct is not more than total) before it writes.
- The history is read on the server when the page loads and passed into the client.
- Why it matters: a person cannot add a result for another account, and a repeated save of the same run id adds nothing.

## Request path

```text
Person presses "Start a new check-in"
  → CheckIn (browser) creates a run id, goes through parts 1 to 4
  → part finishes → CheckIn stores the score in its state
  → after part 4 → saveCheckAction({ id, words, span, speed, reasoning })
     → validateIdentity() → zod check → addCheck(username, id, scores)
     → if new: logPractice(...) and recordSession(... "Brain check-in")
     → revalidatePath("/personal/brain-check-in")
  → returns { ok, history } → CheckIn shows "Check-in saved. Your results are below."
```

Deleting history:

```text
"Delete history" → confirm dialog → deleteCheckHistoryAction()
  → validateIdentity() → clearChecks(username) → revalidatePath
```

## Connections to other apps

- **Activity log**: a completed save adds one entry (key `gym:check:<run id>`, source Mind Gym, area Mind, proof measured). See [../activity-log/README.md](../activity-log/README.md).
- **Practice log**: a completed save adds one line with kind `check`. The practice log is the Mind Gym's store, not this page's.
- **Reasoning items**: the Think generators in `features/gym/think/` are shared with other training apps.
- **Feel and Body**: not linked from this page.

## AI and external calls

- None. The check-in does not call a model or any outside service. The eu-compliance-review note about model calls does not apply. Scores are personal health-related data in a broad sense, so the page states that it is not a medical test.

## Failure handling

- If a part's save fails, the page shows "Your check-in could not be saved. Your scores are kept on this page." with **Try saving again**. The same run id is reused, so a retry does not create a duplicate.
- If the practice log or activity write fails, the check-in is still saved (those calls are caught).
- If delete fails, the results panel shows "The history could not be deleted. Try again."

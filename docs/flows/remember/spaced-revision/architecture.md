# Spaced Revision: architecture

## Parts

- **Pages** (`webui/src/app/(authenticated)/remember/memory-revision/`):
  - `layout.tsx` uses the shared Memory layout (tab bar).
  - `page.tsx` is Today. It loads the due queue, the saved sets, and the question bank.
  - `sets/page.tsx` is Saved sets. It lists every set, due ones first.
  - `[id]/page.tsx` is one set. It shows "Set not found" when the id is unknown for this owner and subject.
  - `loading.tsx`, `[id]/loading.tsx`, `error.tsx`: loading and error screens.
- **Components** (`webui/src/features/learning/memory-revision/components/`):
  - `RevisionDetail.tsx` is the review screen: recall box, grading buttons, missed-item tick boxes, retention plan, edit and delete.
  - `DueBanner.tsx` is the "Due today" card with its Start review link.
  - `SaveSetButton.tsx` saves a Create mnemonics result (used from Create mnemonics, see its README).
- **Today view** (`webui/src/features/learning/memory/components/TodayView.tsx`): the headline, the one primary action, and the lists of due sets and due questions. Its rules are in `learning/memory/lib/today.ts` (`planToday`).
- **Server actions** (`webui/src/features/learning/memory-revision/actions/crud.ts`): load, save, grade, edit, set progress, delete, and add missed items. Each one takes the owner from the signed-in identity, never from the browser.
- **Pure rules** (`webui/src/features/learning/memory-revision/lib/`):
  - `scheduler.ts`: the review gap rules for the four grades (Again, Hard, Good, Easy). Pure: no reads of the clock or files.
  - `review-set.ts`: applies one graded review to a set. Keeps existing fields.
  - `queue.ts`: builds the due queue and applies the daily limit for new sets (`DEFAULT_NEW_PER_DAY`).
  - `missed.ts`: turns the ticked hooks into question-bank items, without duplicates.
  - `recall.ts`: a rough check of typed words against the hooks. It is not a score.
  - `summary.ts` and `summary-core.ts`: the summary used by the Progress Hub.
- **Storage** (`lib/db.ts`): one file, `memory-sets.json`, in the data folder (`DATA_DIR`). Writes are atomic and locked. A file that cannot be read throws, so a later write never replaces it with an empty list.

## Server and browser split

- The browser shows the page and sends a grade, an edit, or a delete as a server action call. It does not decide the next due date.
- The server reads and writes the file, runs the scheduler, and returns the updated set and the refreshed queue.
- The typed recall text and the "Missed any?" ticks stay in the browser until you press a button. They are not saved on their own.
- Pages are rendered per request (`dynamic = "force-dynamic"`), so due counts are current.

## Request path

```text
Grade button (RevisionDetail)
  → gradeMemorySetAction(id, grade)        [server action]
  → validateIdentity, getMasterSubjectScope
  → updateSet under file lock               [db.ts]
  → schedule(state, grade, now)             [scheduler.ts]
  → write memory-sets.json
  → loadDueQueueAction() for the next set
  → screen shows "Recorded. Next revision in …"
```

```text
Add missed items (RevisionDetail)
  → addMissedItemsAction(id, indexes)
  → missedItemsOf(set, indexes)              [missed.ts]
  → add to question bank, or reset matching questions to due now
  → screen shows the result message
```

## Connections to other apps

- **Create mnemonics** creates the sets (via `SaveSetButton`).
- **Question Bank** receives missed items and supplies due questions to Today.
- **Memory Quiz** is linked from Today when questions are due.
- **Progress Hub** reads the summary from `summary.ts`.

## AI and external calls

- None on this screen. No model is called, and no data leaves the server.
- The Spaced Revision screens do not send personal data to an outside service.
- eu-compliance-review applies to the mnemonic and question generation that creates the items (see those apps), not to grading.

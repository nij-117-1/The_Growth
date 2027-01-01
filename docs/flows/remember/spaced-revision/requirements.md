# Spaced Revision: requirements

Status key: Built, Partial, Not built, Unknown. Checks were done by reading the code. No test run is recorded here unless noted.

## Functional

1. **SPACED-REVISION-FR-01** (Built): Today shows how many saved sets and quiz questions are due, and one primary action.
   - Check: with one due set, the Today headline reads "1 due today" and the button "Start review" is shown.
   - Source: `webui/src/features/learning/memory/components/TodayView.tsx`; `webui/src/features/learning/memory/lib/today.ts`.

2. **SPACED-REVISION-FR-02** (Built): Each review is graded Again, Hard, Good, or Easy, with keys 1 to 4.
   - Check: pressing 3 on a due set shows "Recorded. Next revision in …" and moves `dueAt` to a later time.
   - Source: `webui/src/features/learning/memory-revision/components/RevisionDetail.tsx`; `webui/src/features/learning/memory-revision/lib/scheduler.ts`.

3. **SPACED-REVISION-FR-03** (Built): A review before the due time does not move the schedule, except Again.
   - Check: an early Good shows "Early review. The schedule is unchanged." and keeps `dueAt`.
   - Source: `scheduler.ts` (rule in its header); `RevisionDetail.tsx`.

4. **SPACED-REVISION-FR-04** (Built): The title and memory hooks can be edited; review fields are not changed by the edit.
   - Check: after Save changes, "Changes saved." shows and `timesReviewed` is unchanged.
   - Source: `RevisionDetail.tsx`; `webui/src/features/learning/memory-revision/lib/db.ts` (`updateSetContent`).

5. **SPACED-REVISION-FR-05** (Built): A set is deleted only after a second tap.
   - Check: one tap shows "Tap again to delete “<title>”"; the second tap removes the set.
   - Source: `RevisionDetail.tsx`.

6. **SPACED-REVISION-FR-06** (Built): Ticked missed items are added to the Question Bank, and the grade is kept even if that fails.
   - Check: ticking one hook and grading shows the message with "added" or "made … due again"; on failure the message starts "Your grade is saved, but the missed items were not added".
   - Source: `RevisionDetail.tsx`; `learning/memory-revision/lib/missed.ts`.

7. **SPACED-REVISION-FR-07** (Built): At most 10 new sets (never reviewed) are offered per day; the rest wait for tomorrow.
   - Check: with 12 new due sets, the banner shows "2 more new sets wait for tomorrow."
   - Source: `webui/src/features/learning/memory-revision/lib/queue.ts` (`DEFAULT_NEW_PER_DAY = 10`); `DueBanner.tsx`.

8. **SPACED-REVISION-FR-08** (Built): Retention steps can be marked done and the list is saved.
   - Check: marking a step done is still shown after a reload.
   - Source: `RevisionDetail.tsx`; `db.ts` (`updateSetProgress`).

9. **SPACED-REVISION-FR-09** (Built): Saved sets are listed due first, then by next review date.
   - Check: a set due now is listed before one due in 3 days.
   - Source: `webui/src/app/(authenticated)/remember/memory-revision/sets/page.tsx`.

10. **SPACED-REVISION-FR-10** (Unknown): The layout works on phones and tablets.
    - Check: open Today and one set at 390 px wide with no horizontal scroll.
    - Source: class names in the page files (`max-md:`, `sm:`); not run in a browser.

## Non-functional

- **Accessibility**: the grade buttons are labelled with the next gap; saving shows a status line (`role="status"`). Built. Source: `RevisionDetail.tsx`.
- **Language**: English text; dates use the browser's locale. Built. Source: `RevisionDetail.tsx`, `sets/page.tsx`.
- **Retention**: no automatic deletion of old sets or reviews. Review log is capped to the most recent entries. Partial. Source: `types/index.ts` (comment on `reviewLog`), no retention rule found.
- **Performance**: the file is read whole on each request; sets are capped by the file size only. Unknown. Source: `db.ts`.

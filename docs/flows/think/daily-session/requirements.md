# Daily session: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **DAILY-SESSION-FR-01**: The page lists three steps in this order: review what is due, one memory exercise, one thinking drill.
  - Status: Built.
  - Acceptance check: open `/think/session`; the steps read "Review what is due", "One memory exercise", "One thinking drill".
  - Source: `webui/src/features/gym/practice/lib/session.ts` (`sessionSteps`); `DailySession.tsx`.
- **DAILY-SESSION-FR-02**: Each step shows whether it is done, clear, or to do.
  - Status: Built.
  - Acceptance check: with a memory entry today, the memory step reads "Done today." or "Done. You recalled {c} of {t} today.".
  - Source: `lib/view.ts` (`buildSession`); `DailySession.tsx` (`Marker`).
- **DAILY-SESSION-FR-03**: The current step has one main button, and other ways to do the same step are under "Pick a different one".
  - Status: Built.
  - Acceptance check: the current step shows "Start: {title}" and a "Pick a different one" disclosure.
  - Source: `DailySession.tsx` (`CurrentStep`).
- **DAILY-SESSION-FR-04**: The review step opens the revision sets or the memory questions, whichever has items due.
  - Status: Built.
  - Acceptance check: with only questions due, the main button opens "Memory questions".
  - Source: `lib/view.ts` (`reviewStation`).
- **DAILY-SESSION-FR-05**: The memory step picks the exercise practised least recently, with words, numbers, names and shopping list as the pool.
  - Status: Built.
  - Acceptance check: a person who has never done "Names and faces" gets it as the main button.
  - Source: `lib/view.ts` (`pickMemory`); `memory/lib/exercises.ts` (`DRILL_ACTIVITIES`).
- **DAILY-SESSION-FR-06**: The 14-day record marks each day from no practice to memory and thinking.
  - Status: Built.
  - Acceptance check: a day with a memory entry and a set entry shows the full-fill level and the text "memory exercise and thinking set".
  - Source: `lib/view.ts` (`days`); `DailySession.tsx` (`History`).
- **DAILY-SESSION-FR-07**: A brain check-in is suggested once every 30 days.
  - Status: Built.
  - Acceptance check: with no check entry in 30 days, the card reads "A 5-minute check-in gives you a number to compare. Once a month is enough.".
  - Source: `features/gym/practice/lib/session.ts` (`checkInDue`, `CHECK_EVERY_DAYS`).
- **DAILY-SESSION-FR-08**: If the practice log cannot be read, the page still shows, with an alert and without history.
  - Status: Built.
  - Acceptance check: with the log unreadable, the alert "Your practice history could not be loaded, so finished steps may not be marked." shows with "Try again"; the history card is hidden.
  - Source: `app/(authenticated)/think/session/page.tsx`; `DailySession.tsx`.
- **DAILY-SESSION-FR-09**: If the due counts cannot be read, the review step says so and the rest works.
  - Status: Built.
  - Acceptance check: with the due read failing, the review step reads "The due count could not be loaded.".
  - Source: `page.tsx` (`dueReviews`); `lib/view.ts`.
- **DAILY-SESSION-FR-10**: The page is read-only.
  - Status: Built.
  - Acceptance check: the page makes no write; no server action is in this folder.
  - Source: `webui/src/features/gym/daily-session/`.

## Non-functional

- **DAILY-SESSION-NFR-01**: The owner comes from the server session. The due counts use the active master subject.
  - Status: Built.
  - Acceptance check: the page calls `validateIdentity()` and `getMasterSubjectScope()`.
  - Source: `webui/src/app/(authenticated)/think/session/page.tsx`.
- **DAILY-SESSION-NFR-02**: A loading state is shown while the page loads.
  - Status: Built in the code. Not run in a browser.
  - Acceptance check: the loading screen with "Loading today's session..." shows before the page is ready.
  - Source: `webui/src/app/(authenticated)/think/session/loading.tsx`.
- **DAILY-SESSION-NFR-03**: Step rows and links are at least 44px tall on phones.
  - Status: Partial. Code sets `min-h-15` on rows and `min-h-11` on pills; not measured at phone width.
  - Acceptance check: measure a row and a pill at 390px wide.
  - Source: `DailySession.tsx`.

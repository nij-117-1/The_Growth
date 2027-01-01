# Body Basics: requirements

Status key: Built, Partial, Not built, Unknown.

## Functional

- **BODY-FR-01**: The page shows one "For today" step chosen from the person's readiness level, check, movement and weekly minutes.
  - Status: Built.
  - Acceptance: a person with no check sees "Do the 5 minute start check"; with "rest" readiness sees "Rest today".
  - Source: `webui/src/features/body/lib/body.ts` (`nextAction`), `BodyHome.tsx`.
- **BODY-FR-02**: The person can add or remove one glass of water for today, between 0 and 30.
  - Status: Built.
  - Acceptance: the stepper changes the count; the remove button is disabled at zero.
  - Source: `BodyHome.tsx`, `actions.ts` (`addWaterAction`).
- **BODY-FR-03**: The person can tick food habits for today.
  - Status: Built.
  - Acceptance: a tick toggles the habit and the "Food habits" tile shows "N of 4".
  - Source: `BodyHome.tsx`, `actions.ts` (`togglePlateAction`).
- **BODY-FR-04**: The person can log a movement session with minutes, and for strength an exercise, sets and reps.
  - Status: Built.
  - Acceptance: adding a session adds minutes to the week total and to the recovery log for that day.
  - Source: `BodyHome.tsx` (`MoveForm`), `actions.ts` (`addMoveAction`), `lib/store.ts` (`addTrainingMinutes`).
- **BODY-FR-05**: The person can delete one movement entry.
  - Status: Built.
  - Acceptance: the entry disappears and its minutes are taken back from that day's recovery log.
  - Source: `actions.ts` (`deleteMoveAction`).
- **BODY-FR-06**: The person can save a five-minute check with up to six results, and see the latest with the first result for comparison.
  - Status: Built.
  - Acceptance: a save with no results is refused with "Fill in at least one test."; the card shows "(first: N)" when an earlier check exists.
  - Source: `BodyHome.tsx` (`StartCheck`), `actions.ts` (`saveCheckAction`).
- **BODY-FR-07**: The person can delete the latest check with two taps.
  - Status: Built.
  - Acceptance: the first tap shows "Tap again to delete the check of {date}"; the second deletes it.
  - Source: `BodyHome.tsx`, `TwoTap.tsx`.
- **BODY-FR-08**: The person can delete all Body data with two taps.
  - Status: Partial. The button and its confirm text name sleep, water, movement and checks. The action resets the whole document, which also clears food habits, wind-down ticks, the age group and any experiment.
  - Acceptance: after the second tap every Body list is empty and the age group shows "18 or over".
  - Source: `BodyHome.tsx`, `actions.ts` (`deleteBodyDataAction`).
- **BODY-FR-09**: Future days cannot be logged for night, check or movement.
  - Status: Built.
  - Acceptance: a night or check dated after today returns "You cannot log a day that has not happened yet."
  - Source: `actions.ts` (`saveNightAction`, `saveCheckAction`, `addMoveAction`).
- **BODY-FR-10**: The seven-day strip shows four dots per day, with a hidden sentence for screen readers.
  - Status: Built.
  - Source: `BodyHome.tsx` (`WeekStrip`), `body.ts` (`weekOverview`).
- **BODY-FR-11**: No model call is made from this page.
  - Status: Built.
  - Source: `webui/src/features/body` search for model imports: none.

## Non-functional

- **BODY-NFR-01 (accessibility)**: icon-only buttons have labels; errors use an alert region; the glass count is a status region.
  - Status: Built in code. Not run with a screen reader.
  - Source: `BodyHome.tsx`.
- **BODY-NFR-02 (data safety)**: writes are applied on the server to the stored copy under a lock; a failed write shows an error and does not empty the page.
  - Status: Built. The lock is the per-file lock in `user-data-store`.
  - Source: `webui/src/features/user-data/lib/user-data-store.ts`, `actions.ts` (`change`).
- **BODY-NFR-03 (retention)**: per-day lists keep 400 days; movement keeps 1000 sessions.
  - Status: Built.
  - Source: `lib/body.ts` (`KEEP`), `actions.ts` (`slice(0, 1000)`).
- **BODY-NFR-04 (language and advice)**: the page gives general advice (WHO and UK figures in the text) and says it is not a medical check.
  - Status: Built. The advice figures were not checked against the current source documents.
  - Source: `BodyHome.tsx`, `lib/body.ts`.

## Open questions

- Delete-all scope versus its confirm text (BODY-FR-08).
- The recovery-log copies are not removed by "Delete Body data". The code comment says the recovery log has its own delete; that delete is not on this page.
- The reminders link on this page uses `/tools/reminders`, which redirects to `/tasks/reminders`. Works, but the link could point to the new address.

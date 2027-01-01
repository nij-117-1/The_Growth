# Trip checklist: requirements

Status key: **Built**, **Partial**, **Not built**, **Unknown**.

## Functional

- **TRIP-CHECKLIST-FR-01: Tick the fixed items.** Built.
  - Acceptance: each of the 17 items in five sections can be ticked and unticked; the tick is saved and still shown after a reload.
  - Source: `TripChecklist.tsx`, `reducer.ts` (`applyTripChange`), `list.ts` (`SECTIONS`).
- **TRIP-CHECKLIST-FR-02: Add and remove own items.** Partial.
  - Acceptance: an item of 1 to 120 characters can be added and then deleted with two taps. Up to 30 own items are allowed.
  - Source: `TripChecklist.tsx`, `reducer.ts` (`MAX_OWN`).
  - Partial: when 30 items exist, the add does nothing and shows no message (the server returns the same state, and the page clears the field).
- **TRIP-CHECKLIST-FR-03: Progress and next step.** Built.
  - Acceptance: the header shows "{ready} of {total} ready", the progress bar matches, and "Next up" names the first unticked item in display order with "Mark done".
  - Source: `TripChecklist.tsx`, `list.ts` (`nextItem`, `allItems`).
- **TRIP-CHECKLIST-FR-04: Completion is recorded once per trip.** Built.
  - Acceptance: completing the checklist writes one activity log entry keyed to the trip id; unticking removes it.
  - Source: `actions.ts` (`changeTripAction`).
- **TRIP-CHECKLIST-FR-05: Start a new trip.** Built.
  - Acceptance: a two-tap "Start a new trip" clears all ticks, makes a new trip id, keeps own items, and leaves the finished trip's log entry.
  - Source: `TripChecklist.tsx`, `reducer.ts` (`reset`), `actions.ts`.
- **TRIP-CHECKLIST-FR-06: Retry a failed change.** Built.
  - Acceptance: a failed change shows an error and "Try again", which sends the same change.
  - Source: `TripChecklist.tsx` (`run`, `ErrorState`).
- **TRIP-CHECKLIST-FR-07: Practice link.** Built.
  - Acceptance: "Practise lost luggage and check-in talk" opens `/linguistic/roleplay`, which exists.
  - Source: `TripChecklist.tsx`; route `webui/src/app/(authenticated)/linguistic/roleplay/page.tsx`.
- **TRIP-CHECKLIST-FR-08: Old addresses redirect.** Built.
  - Acceptance: `/tools/trip-checklist` and `/organise/trip-checklist` redirect to `/personal/trip-checklist`.
  - Source: `webui/next.config` (redirects), `features/navigation/lib/app-categories.ts` (`MOVED_ADDRESSES`).
- **TRIP-CHECKLIST-FR-09: Country disclaimer.** Built.
  - Acceptance: the status line says entry and safety rules differ by country and to check official sources.
  - Source: `TripChecklist.tsx`.
- **TRIP-CHECKLIST-FR-10: No AI.** Built.
  - Acceptance: no model is called.

## Non-functional

- **TRIP-CHECKLIST-NFR-01: Owner only.** Built.
  - Acceptance: read and change take the owner from the session.
  - Source: `actions.ts`.
- **TRIP-CHECKLIST-NFR-02: Accessibility.** Built.
  - Acceptance: each checkbox has its label; progress uses `role="progressbar"`; the status is a polite status line; delete and reset say what will happen.
  - Source: `TripChecklist.tsx`.
- **TRIP-CHECKLIST-NFR-03: Pure rules are tested.** Built (tests exist; not run here).
  - Acceptance: `list.test.ts`, `reducer.test.ts` and `store.test.ts` in `webui/src/features/practical/trip/` use `node:test`.

## Open questions

- Silent refusal at 30 own items (FR-02, Partial).
- A damaged stored file is read without normalisation.
- Whether a change to an unknown item id should be reported is not stated.

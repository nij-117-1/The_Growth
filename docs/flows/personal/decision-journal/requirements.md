# Decision journal: requirements

Status key: **Built**, **Partial**, **Not built**, **Unknown**.

## Functional

- **DECISION-JOURNAL-FR-01: Write a decision.** Built.
  - Acceptance: with a choice, an expectation, a sureness (50 to 99) and a check date, "Save decision" adds the decision at the top and shows "Saved. It will wait here for its date.".
  - Source: `components/DecisionForm.tsx`, `components/Journal.tsx`, `actions.ts` (`addDecisionAction`).
- **DECISION-JOURNAL-FR-02: Optional details.** Built.
  - Acceptance: "Add other options or what could go wrong (optional)" holds two optional fields; they are saved if filled in.
  - Source: `DecisionForm.tsx`, `lib/decisions.ts`.
- **DECISION-JOURNAL-FR-03: Grouping by date.** Built.
  - Acceptance: decisions with a check date today or earlier and no result are in "Ready to check"; later dates are in "Waiting for their date"; checked ones are in "Checked".
  - Source: `lib/sections.ts` (`groupDecisions`, `isReady`).
- **DECISION-JOURNAL-FR-04: Check what happened.** Built.
  - Acceptance: on a ready decision, "Save what happened" records the text and one of three outcomes; the decision moves to "Checked" after the page refreshes.
  - Source: `components/ReviewForm.tsx`, `components/DecisionCard.tsx`, `actions.ts` (`reviewDecisionAction`).
- **DECISION-JOURNAL-FR-05: Calibration summary.** Built.
  - Acceptance: after three checks, the summary shows counts by outcome and the count of decisions at 90% or more sureness that went as expected.
  - Source: `components/Calibration.tsx`, `lib/sections.ts` (`calibration`, `CALIBRATION_MIN`, `HIGH_SURE`).
- **DECISION-JOURNAL-FR-06: Delete with two taps.** Built.
  - Acceptance: "Delete" then "Tap again to delete this decision" removes the decision and its activity entries.
  - Source: `components/DecisionCard.tsx`, `webui/src/features/gym/progress/components/ConfirmButton.tsx`, `actions.ts` (`deleteDecisionAction`).
- **DECISION-JOURNAL-FR-07: Example to start.** Built.
  - Acceptance: with no decisions, "Use this example" fills the form with the example; nothing is saved until the person saves.
  - Source: `components/Journal.tsx`, `components/DecisionForm.tsx` (`EXAMPLE_DRAFT`).
- **DECISION-JOURNAL-FR-08: Limit of 200.** Built.
  - Acceptance: a 201st decision is refused with "You can keep 200 decisions. Delete one first.".
  - Source: `actions.ts`, `lib/decisions.ts` (`DECISION_LIMIT`).
- **DECISION-JOURNAL-FR-09: Check date cannot be in the past.** Built.
  - Acceptance: the date field has a minimum of today. The server checks the date format only.
  - Source: `components/DecisionForm.tsx` (`min={today}`), `actions.ts` (`isDateKey`).
- **DECISION-JOURNAL-FR-10: Activity log credit.** Built.
  - Acceptance: writing and checking a decision each add one activity entry; deleting removes them.
  - Source: `actions.ts` (`recordSession`, `removeActivity`).
- **DECISION-JOURNAL-FR-11: No AI.** Built.
  - Acceptance: no model is called; the page says so.
  - Source: `webui/src/features/gym/decisions/actions.ts` (header comment), `decisions/page.tsx` (description).

## Non-functional

- **DECISION-JOURNAL-NFR-01: Owner only.** Built.
  - Acceptance: every action takes the owner from the session.
  - Source: `actions.ts`, `page.tsx`.
- **DECISION-JOURNAL-NFR-02: Text is kept after a failed save.** Built.
  - Acceptance: a failed save leaves the form text in place.
  - Source: `Journal.tsx`, `DecisionForm.tsx`, `ReviewForm.tsx`.
- **DECISION-JOURNAL-NFR-03: Accessibility.** Built.
  - Acceptance: fields are labelled; the sureness picker is a fieldset with a legend; errors use `role="alert"`; notices use `role="status"`.
  - Source: `DecisionForm.tsx`, `ReviewForm.tsx`, `Calibration.tsx`.
- **DECISION-JOURNAL-NFR-04: Gentle calibration wording.** Built.
  - Acceptance: the summary says the numbers are small and are for noticing patterns.
  - Source: `components/Calibration.tsx`.

## Open questions

- A second check of the same decision is accepted and replaces the first result. Status Unknown as to intent.
- The server accepts any whole-number sureness from 50 to 99; the page offers six steps. Partial consistency.
- Export inclusion not traced.
- Whether a page left open past midnight should refresh its groups is not addressed. Status Unknown.

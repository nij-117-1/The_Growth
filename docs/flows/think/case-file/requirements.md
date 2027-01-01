# Case File: requirements

Status meanings: Built (the code does it), Partial (part is done), Not built (asked for but absent), Unknown (checked by reading only, not run).

## Functional

- **CASE-FR-01** (Built): The learner can start the hand-written sample case with no AI.
  - Acceptance: press "Try the sample case"; the case "The late train" appears with the label "Sample case, written by hand. No AI used.".
  - Source: `components/CaseFilePage.tsx` (`startSample`), `lib/sample.ts`.

- **CASE-FR-02** (Built): The learner can ask for a new AI case by theme and level.
  - Acceptance: choose Mystery and Hard; press "New case"; a case with six or more scraps and at least three claims appears.
  - Source: `actions/index.ts` (`newCaseAction`), `components/CaseFilePage.tsx`.

- **CASE-FR-03** (Built): An AI case is shown only when a second reader agrees with its answer key.
  - Acceptance: claims where the solver's verdict differs are removed; with fewer than three, "That case did not pass the fairness check. Try again." shows.
  - Source: `actions/index.ts` (`agreedClaims`), `lib/grade.ts` (`MIN_CLAIMS`).

- **CASE-FR-04** (Built): The learner chooses a verdict and pins scraps before checking.
  - Acceptance: "Check my deduction" is disabled until a verdict is chosen; pins can be toggled before checking.
  - Source: `components/CaseFilePage.tsx`.

- **CASE-FR-05** (Built): Checking gives one outcome per claim, from five kinds.
  - Acceptance: the outcome headings are "Clean deduction.", "You jumped too far.", "You were too cautious.", "Right verdict, but your proof is missing a key scrap.", and "Right verdict, though you pinned more than was needed.".
  - Source: `lib/grade.ts` (`grade`), `components/CaseFilePage.tsx` (`HEADLINES`).

- **CASE-FR-06** (Built): After checking, the right answer and the proof scraps are shown.
  - Acceptance: the line "The answer is “{verdict}”." and the "Key evidence" label show on the proof scraps.
  - Source: `components/CaseFilePage.tsx`.

- **CASE-FR-07** (Built): After the last claim, the learner gets a count and one line of advice.
  - Acceptance: "Clean deductions: {n} of {total}." and a habit line show.
  - Source: `lib/grade.ts` (`habit`), `components/CaseFilePage.tsx`.

- **CASE-FR-08** (Built): Finished cases are listed for the session.
  - Acceptance: finish a case and press "Start another case"; the case shows under "Earlier cases in this session (n)".
  - Source: `components/CaseFilePage.tsx` (`past`).

- **CASE-FR-09** (Built): "New case" on a case in progress needs a second tap.
  - Acceptance: the first tap shows "Tap again to drop this case".
  - Source: `components/CaseFilePage.tsx`.

- **CASE-FR-10** (Partial): A case in progress survives a reload.
  - Acceptance: start a case, reload; the case returns. Not run in a browser; the mechanism is the saved game hook.
  - Source: `usePersistedState` with key `practice.deduction.game.v1`.

- **CASE-FR-11** (Built): The case is labelled as AI-written or hand-written.
  - Acceptance: "AI-written case." or "Sample case, written by hand. No AI used." shows under the title.
  - Source: `components/CaseFilePage.tsx`.

## Non-functional

- **CASE-NFR-01** (Built, code only): Only the theme and level are sent to the model at the writer step; no learner text is sent.
  - Acceptance: the writer sections are "Theme", "Level", and a variety seed.
  - Source: `actions/index.ts` (`newCaseAction`).

- **CASE-NFR-02** (Partial, code only): The sign-in check runs for the action.
  - Acceptance: the action does not call `validateIdentity()` directly. Whether the layout check covers it was not confirmed.
  - Source: `actions/index.ts`.

- **CASE-NFR-03** (Unknown): Retention of finished cases. No rule was found.
  - Acceptance: a written rule exists.
  - Source: `components/CaseFilePage.tsx` (`past`).

- **CASE-NFR-04** (Unknown): Language. The interface is English only.
  - Acceptance: not tested.
  - Source: `components/CaseFilePage.tsx`.

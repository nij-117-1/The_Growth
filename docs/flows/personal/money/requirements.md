# Money (first step): requirements

Status key: Built, Partial, Not built, Unknown.

## Functional

- **MONEYFIRST-FR-01**: The page asks eight yes or no questions one at a time.
  - Status: Built.
  - Acceptance: "Question 1 of 8" shows the first question with Yes, No and Not sure buttons.
  - Source: `webui/src/features/money/components/StartCheck.tsx`, `webui/src/features/money/lib/check.ts` (`QUESTIONS`).
- **MONEYFIRST-FR-02**: The walk stops at the first answer that is not yes, and shows that question's first step.
  - Status: Built.
  - Acceptance: answering No to question 1 shows "Know where your money goes" and the line "Because you answered no or not sure to: …".
  - Source: `check.ts` (`walkCheck`).
- **MONEYFIRST-FR-03**: Not sure counts as no.
  - Status: Built.
  - Acceptance: the "Not sure" button gives the same result as "No"; the note under the buttons says so.
  - Source: `StartCheck.tsx`.
- **MONEYFIRST-FR-04**: All eight answered with yes shows "Start investing carefully".
  - Status: Built.
  - Acceptance: eight Yes answers show "All 8 questions answered" and that title.
  - Source: `check.ts` (`walkCheck`, last return).
- **MONEYFIRST-FR-05**: Change last answer and Start again work from the result.
  - Status: Built.
  - Acceptance: "Change last answer" shows the last question again; "Start again" shows question 1.
  - Source: `StartCheck.tsx`.
- **MONEYFIRST-FR-06**: The result links to the money page for the step.
  - Status: Built.
  - Acceptance: the "Know where your money goes" result links to "Open My budget" at `/personal/budget`.
  - Source: `check.ts` (`place`), `StartCheck.tsx`.
- **MONEYFIRST-FR-07**: "Add a money path" adds one money path, without replacing the path being worked on.
  - Status: Built.
  - Acceptance: a second press shows "Your money path is ready." and does not add another path with the same goal.
  - Source: `webui/src/features/money/actions.ts` (`addMoneyPathAction`).
- **MONEYFIRST-FR-08**: The path limit is respected.
  - Status: Built.
  - Acceptance: with 10 paths, the message "You can keep 10 paths. Delete one on the Path map first." appears.
  - Source: `actions.ts`, `webui/src/features/path/types.ts` (`LIMITS.paths`).
- **MONEYFIRST-FR-09**: Answers are not stored.
  - Status: Built.
  - Acceptance: after a reload the walk starts again at question 1.
  - Source: `StartCheck.tsx` (state only).
- **MONEYFIRST-FR-10**: No model is called.
  - Status: Built.
  - Source: `webui/src/features/money` search for model imports: none in these files.

## Non-functional

- **MONEYFIRST-NFR-01 (accessibility)**: focus moves to each new question or result after a press; the progress bar has a label and value text; errors are announced.
  - Status: Built in code. Not run with a screen reader.
  - Source: `StartCheck.tsx`.
- **MONEYFIRST-NFR-02 (general information)**: the shared note says the content is general information, not financial, tax or legal advice.
  - Status: Built.
  - Source: `webui/src/features/money/lib/topics.ts` (`MONEY_NOTE`), `MoneyShell.tsx`.
- **MONEYFIRST-NFR-03 (country rules)**: rules differ by country; the note asks the person to check their country's official source. The ladder reasons are general, not country specific.
  - Status: Built as a note. Content accuracy for any country was not checked.
  - Source: `topics.ts`, `check.ts`.

## Open questions

- Whether the money path feeds any AI advice in the path area (not traced).
- Layout at phone and desktop widths was not run.

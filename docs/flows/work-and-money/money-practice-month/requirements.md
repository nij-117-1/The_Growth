# Money Practice Month: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **PRACTICE-FR-01**: The month has five steps, shown in order, with a count such as "Step 2 of 5".
  - Status: Built.
  - Acceptance check: the first screen reads "Step 1 of 5" and the title "Pay day"; after one choice it reads "Step 2 of 5".
  - Source: `webui/src/features/money/lib/practice.ts` (`TURNS`); `webui/src/features/money/components/PracticeMonth.tsx`.
- **PRACTICE-FR-02**: Each choice shows its money effect before it is picked.
  - Status: Built.
  - Acceptance check: the "Pay day" choice "Put it into savings now" shows "100 to savings"; "Week 1: food" "Takeaways most nights" shows "−300".
  - Source: `practice.ts` (`priceLabel`); `PracticeMonth.tsx`.
- **PRACTICE-FR-03**: The balances are worked out by code, not typed: money left to spend, savings and card debt.
  - Status: Built.
  - Acceptance check: after "Pay day" with "Put it into savings now", the "To spend" figure is 600 and "Savings" is 200.
  - Source: `practice.ts` (`playMonth`).
- **PRACTICE-FR-04**: A shortfall goes onto the card, and the card is charged 2 percent at the end of the month.
  - Status: Built.
  - Acceptance check: a month that runs out says "The money ran out, so {amount} went on the card."; the end text adds "The card charged {amount} interest this month."
  - Source: `practice.ts` (`playMonth`, `CARD_MONTHLY_PERCENT`).
- **PRACTICE-FR-05**: The statement prints one line per choice made, with the money left after it.
  - Status: Built.
  - Acceptance check: after two choices the statement has two lines; the empty text "No choices yet" is gone.
  - Source: `practice.ts` (`statement`); `PracticeMonth.tsx`.
- **PRACTICE-FR-06**: The end of the month names the biggest spend.
  - Status: Built.
  - Acceptance check: with a 600 phone purchase and a 160 food choice, the line reads "Biggest spend: Buy a new phone, 600 (Week 3: a surprise)."
  - Source: `practice.ts` (`biggestSpend`); `PracticeMonth.tsx`.
- **PRACTICE-FR-07**: Undo goes back one step and play again clears the month.
  - Status: Built.
  - Acceptance check: after two choices, "Undo last choice" leaves one; "Play again" shows "Step 1 of 5" again.
  - Source: `PracticeMonth.tsx` (`undo`, `playAgain`).
- **PRACTICE-FR-08**: A finished month is recorded once per day to the activity log, and the person is told.
  - Status: Built.
  - Acceptance check: finish a month; "Saved to today's activity log." shows; the activity log has the key `money-practice:{day}`.
  - Source: `webui/src/features/money/actions.ts` (`finishPracticeAction`); `PracticeMonth.tsx`.
- **PRACTICE-FR-09**: If the save fails, the person can try again and keep the choices.
  - Status: Built.
  - Acceptance check: with the log unavailable, the message "This month could not be saved to your activity log. Your choices are still here, so try again." shows with "Try again".
  - Source: `PracticeMonth.tsx` (`ErrorState`); `actions.ts`.
- **PRACTICE-FR-10**: The month is general practice, with the notice shown on the page.
  - Status: Built.
  - Acceptance check: the footnote reads "General information, not financial, tax or legal advice. AI can be wrong. Rules differ by country, so check your country's official source."
  - Source: `webui/src/features/money/lib/topics.ts` (`MONEY_NOTE`).
- **PRACTICE-FR-11**: The month is not kept after a reload.
  - Status: Built.
  - Acceptance check: start a month, reload; the page shows "Step 1 of 5".
  - Source: `PracticeMonth.tsx` (local state only). Note: this is the current behaviour; no requirement says it must persist.

## Non-functional

- **PRACTICE-NFR-01 (accessibility)**: Focus moves to the new step heading after each choice, undo or restart; choices are labelled buttons.
  - Status: Built.
  - Acceptance check: press a choice with the keyboard; the step heading receives focus.
  - Source: `PracticeMonth.tsx` (`headingRef`, `moved`).
- **PRACTICE-NFR-02 (privacy)**: No personal data is entered; the only stored item is one activity entry with a date key.
  - Status: Built.
  - Acceptance check: the activity entry has no amounts and no names.
  - Source: `actions.ts`.
- **PRACTICE-NFR-03 (language)**: All text is English.
  - Status: Built.
  - Acceptance check: the on-screen text is English.
  - Source: `PracticeMonth.tsx`; `practice.ts`.
- **PRACTICE-NFR-04 (retention)**: The activity entry stays until the person removes it through the activity log; no automatic deletion was found.
  - Status: Unknown.
  - Acceptance check: a written retention rule exists, or the owner confirms one.
  - Source: `webui/src/features/activity-log/lib/store.ts`.

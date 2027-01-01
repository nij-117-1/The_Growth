# Money calculators: requirements

Status key: **Built**, **Partial**, **Not built**, **Unknown**.

## Functional

- **MONEY-CALC-FR-01: Savings growth.** Built.
  - Acceptance: with already saved, the monthly amount, yearly rate, years and yearly fee, the result shows the total, the amount put in, and the growth (or the shortfall when the fee is larger).
  - Source: `webui/src/features/money/components/Calculators.tsx` (`Growth`), `lib/calc.ts` (`growth`, `growthGap`).
- **MONEY-CALC-FR-02: Loan cost.** Built.
  - Acceptance: with amount, yearly interest and months, the result shows the monthly payment, the total paid and the interest; zero months shows "Enter at least one month.".
  - Source: `Calculators.tsx` (`Loan`), `lib/calc.ts` (`loan`).
- **MONEY-CALC-FR-03: Which debt first.** Built.
  - Acceptance: with one or more debts, the two orders (highest rate first, smallest balance first) show months, interest and the order of clearing; the saving between them is shown in plain words.
  - Source: `Calculators.tsx` (`Payoff`), `lib/calc.ts` (`payoff`, `orderSaving`).
- **MONEY-CALC-FR-04: Example numbers.** Built.
  - Acceptance: "Try example numbers" fills two example debts and an extra payment of 50 when the extra is still 0.
  - Source: `Calculators.tsx` (`EXAMPLE_DEBTS`, `EXAMPLE_EXTRA`).
- **MONEY-CALC-FR-05: Nothing is saved.** Built.
  - Acceptance: no request is sent and no file is written when a number is typed.
  - Source: `Calculators.tsx` (no server calls), `personal/calculators/page.tsx` (session check only).
- **MONEY-CALC-FR-06: Negative numbers count as zero.** Built.
  - Acceptance: a negative number shows "Enter 0 or more. Negative numbers are counted as 0." and the sum uses 0.
  - Source: `Calculators.tsx` (`Field`, `clamp`, `isNegative`).
- **MONEY-CALC-FR-07: Link to the budget.** Built.
  - Acceptance: "Add this to My budget" opens `/personal/budget`.
  - Source: `Calculators.tsx` (`NextStep`).
- **MONEY-CALC-FR-08: No AI.** Built.
  - Acceptance: the page says the sums are done by the app; no model is called.
  - Source: `personal/calculators/page.tsx` (intro), `lib/calc.ts`.
- **MONEY-CALC-FR-09: Debt advice when debts never clear.** Built.
  - Acceptance: the result says the payments never clear the debts and points to free debt advice.
  - Source: `Calculators.tsx` (`Payoff`).

## Non-functional

- **MONEY-CALC-NFR-01: Accuracy note.** Built.
  - Acceptance: each result has a footnote that lenders may differ; the money note is on every money page.
  - Source: `Calculators.tsx`, `MoneyShell.tsx`.
- **MONEY-CALC-NFR-02: Accessibility.** Built.
  - Acceptance: fields are labelled; the invalid state is announced; results are in status regions.
  - Source: `Calculators.tsx`.
- **MONEY-CALC-NFR-03: Termination of the debt sum.** Built.
  - Acceptance: the debt sum stops after 600 months and returns no plan rather than looping.
  - Source: `lib/calc.ts` (`MAX_PAYOFF_MONTHS`).

## Open questions

- Nav label "Money Calculators" and page title "Calculators" differ. Status Unknown as to intent.
- Savings and loan rules are simplified (no tax, no fee schedule for loans). The page says so. Status Partial against a real lender's terms.
- The sums were not run in a browser; the formulas were read from `calc.ts`.

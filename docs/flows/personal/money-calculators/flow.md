# Money calculators: flow

## Steps

1. **Open the page** at `/personal/calculators`. The Debts tab opens first.
2. **Pick a sum** with the three-way switch: **Debts**, **Loan** or **Savings**.
3. **Type numbers** into the fields. The result updates at once.
4. **Optional**: go to My budget with **Add this to My budget** (a link; nothing is copied).

### Branches

- Debts with no amounts typed: the page offers "Try example numbers", which fills two example debts and an extra payment of 50.
- Debts that never clear: the result says so and suggests free debt advice.
- Loan with zero months: "Enter at least one month." appears instead of a result.
- A negative number typed: the field is marked and the note "Enter 0 or more. Negative numbers are counted as 0." appears; the sum uses 0.
- Debts: the "Debt" blocks can be added up to 8.

## Page: Calculators (`/personal/calculators`)

### Identity

- Route: `/personal/calculators`
- Source: `webui/src/app/(authenticated)/personal/calculators/page.tsx` (server). Client component `webui/src/features/money/components/Calculators.tsx`.
- Route group `(authenticated)` is not in the URL.

### Purpose

Help the person see what a debt order, a loan or savings will cost, using their own numbers, without saving anything.

### Layout regions

1. Money shell: title, intro, money tabs, and the money note.
2. Nothing-is-saved note and the three-way switch.
3. The open sum: inputs (main area) and result panel (beside them on wide screens, below them on phones).

### On-screen text

Shell (`personal/calculators/page.tsx`):

- Title: "Calculators". Intro: "The sums are done by the app, not by AI."
- Tabs: "Start", "Practice month", "Calculators", "My budget".
- Foot note: "General information, not financial, tax or legal advice. AI can be wrong. Rules differ by country, so check your country's official source."

Switch (`Calculators.tsx`):

- Note: "Nothing on this page is saved, so it is not stored or shared. Type only the numbers you need."
- Group label: "What do you want to work out?"
- Buttons: "Debts", "Loan", "Savings".

Savings (`Growth`):

- Heading: "Savings growth".
- Fields: "Already saved", "Added each month", "Yearly rate %", "Years", "Yearly fee %".
- Result: "Could grow to", then the total. "You put in {amount}." then "{amount} of the total is growth." or, when the fee takes more: "The fee means you end {amount} below what you put in."
- Footnote: "A steady rate is an assumption. Real investments go up and down and can lose money."
- Link: "Add this to My budget".

Loan (`Loan`):

- Heading: "What a loan costs".
- Fields: "Amount borrowed", "Yearly interest %", "Months to repay".
- Result: "Each month", then the monthly payment. "{total} in all, of which {interest} is interest."
- Footnote: "Fees are not included. Lenders may work out interest differently, so read the agreement."
- Empty: "Enter at least one month."
- Link: "Add this to My budget".

Debts (`Payoff`):

- Heading: "Which debt first?"
- Note: "Nothing here is saved. Do not type account numbers."
- Starter (no amounts yet): "Not sure what to type? Try example numbers and change them." with button "Try example numbers" (fills "Example card" and "Example loan" and sets the extra payment to 50 if it is still 0).
- Each debt block: legend "Debt {n}"; fields "Name (optional)", "Still owed", "Yearly interest %", "Minimum a month".
- Button: "Add a debt" (up to 8).
- Field: "Extra you can pay each month".
- Result heading: "Two ways to clear the same debts".
- Comparison: "Both orders cost about the same interest." or "Highest interest rate first saves {amount} in interest." or "Smallest balance first saves {amount} in interest."
- Plan blocks: "Highest interest rate first" and "Smallest balance first". Each shows "{months} months, {interest} interest." and "Cleared in order: {name} (month {n}), …".
- No plan: "These payments never clear the debts. Get free debt advice from an official or charity service."
- Footnote: "Calculated from the numbers you typed. Lenders may count interest differently."
- Empty: "Type what you owe for a debt and the two orders appear here."
- Link: "Add this to My budget".

Field messages: "Enter 0 or more. Negative numbers are counted as 0."

### The three sums, in plain words

- **Savings**: each month, the total is multiplied by (1 + yearly rate minus fee, divided by 12 months) and the monthly amount is added. Payments are made at the end of each month.
- **Loan**: the standard monthly payment for the amount, the yearly interest (divided by 12) and the number of months. Total is payments times months; interest is total minus amount borrowed.
- **Debts**: every month the minimum is paid on each open debt, after its interest is added. The extra money (and the minimums of cleared debts) goes to one debt at a time: the highest rate first, or the smallest balance first. The page gives up after 600 months.

### States

- **Empty**: the starter text (Debts) or the "Enter at least one month." text (Loan).
- **Result**: the result panel with the figures and the footnote.
- **Error**: none on the server. Field messages appear for negative numbers.
- **Success**: not applicable; nothing is saved.

### Actions

- **Switch sum**: shows that sum; typed numbers are kept.
- **Type**: updates the result at once. No confirm; nothing is saved.
- **Try example numbers**: fills the debts with examples.
- **Add a debt**: adds one more debt block (up to 8).
- **Add this to My budget**: opens `/personal/budget`.

### Data on this page

Nothing is stored. See [data.md](data.md).

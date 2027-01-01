# Budget: flow

## Steps

1. **Open the page** at `/personal/budget`. The current month is selected and the sheet opens with five starter lines (Pay, Rent, Food, Travel, Phone and internet) if nothing is saved for this month.
2. **Type the lines**: a name and an amount for each money-in or money-out line. Add a line, or remove one.
3. **Read the summary**: money in, money out, what is left, and where the money out goes.
4. **Save this month**. The message "Saved." appears, and the month is listed under "Saved months".
5. **Other months**: change the month, or choose one from "Saved months". Unsaved typing for each month is kept while the page stays open.
6. **Copy last month** (optional): copies the latest saved month's lines into the current sheet, for the person to check and save.
7. **Delete this month** (optional): two taps.

### Branches

- Nothing saved for the month and nothing typed: the "Nothing is saved for…" note is shown.
- A line has a name but no amount: it is left out of the totals and the save.
- A line has an amount but no name: saving is refused with "Give every line a name."
- Save with no amounts at all: "Add at least one amount first." (no server call).
- More money out than in: a warning line is added to the summary.
- Copy is offered only when the sheet has no typed amounts.
- Saving fails: the message is shown and the typing stays.

## Page: My budget (`/personal/budget`)

### Identity

- Route: `/personal/budget`
- Source: `webui/src/app/(authenticated)/personal/budget/page.tsx` (server). Client components: `BudgetSheet.tsx`, `BudgetSummary.tsx`, `SavedMonths.tsx`, in `webui/src/features/money/components/`.
- Route group `(authenticated)` is not in the URL.

### Purpose

Let the person keep one month of money in and money out on one sheet, see what is left, and compare months.

### Layout regions

1. Money shell: title, intro, money tabs, and the money note at the foot.
2. Sheet (main column): month picker, notes, copy button, "Money in" lines, "Money out" lines, save and delete, the message line, the privacy note.
3. Summary (right column on wide screens): month title, totals, the summary sentence, and "Where the money goes".
4. Saved months (right column on wide screens, below the summary).

### On-screen text

Shell (`MoneyShell.tsx`, `personal/budget/page.tsx`):

- Title: "My budget". Intro: "One month on one sheet. Names and amounts only."
- Tabs: "Start", "Practice month", "Calculators", "My budget".
- Foot note (every money page): "General information, not financial, tax or legal advice. AI can be wrong. Rules differ by country, so check your country's official source."
- Page error (when the budget cannot be read): "Your budget could not be loaded. Nothing was changed. Reload the page."

Sheet (`BudgetSheet.tsx`):

- Field label: "Month".
- Empty-month note: "Nothing is saved for {Month Year} yet. Type what comes in and what goes out. Lines with no amount are left out. Example: pay 1200 and rent 500 leaves 700."
- Copy button: "Copy {Month Year} into this month" (only when a saved month exists and nothing is typed).
- Group headings: "Money in", "Money out".
- Names: "Name of line {n} in money in" or "Name of line {n} in money out".
- Amounts: placeholder "e.g. 1200"; label "Amount for {line name}".
- Remove: "Remove {line name}".
- Add: "Add a line".
- Buttons: "Save this month" (or "Saving the month"); "Delete this month" (second tap: "Tap again to delete the sheet for {Month Year}").
- Unsaved note: "Changes not saved yet."
- Messages: "Saved." · "Deleted." · "Add at least one amount first." · "Copied {Month Year}. Check the amounts, then save this month."
- Privacy note: "Only you see this. It is stored with your account and is not sent to the AI. No bank connection: leave out account and card numbers. The budget is shared across all your skills, because it is one budget for your money."
- Starter line names: "Pay" (money in); "Rent", "Food", "Travel", "Phone and internet" (money out). Amounts start empty.

Summary (`BudgetSummary.tsx`):

- Heading: the month name (for example "July 2026").
- Totals: "Money in", "Money out", "Left".
- Summary sentence: "In {income}, out {spent}, left {left}." plus, when left is negative, " More goes out than comes in. Look for one line to reduce, and get free debt advice if bills are at risk."
- Share heading: "Where the money goes". Each line: its name (or "Unnamed line") and its percent.

Saved months (`SavedMonths.tsx`):

- Heading: "Saved months" with the count when there are any.
- Empty: "No saved months yet" with the text "Save a month and it appears here with what was left. For example, pay 1200 and rent 500 leaves 700."
- Each row: the month name, the word "left" for screen readers, and the amount left.

Server messages (`webui/src/features/money/actions.ts`):

- "You can keep 36 months. Delete an old one first."
- "That could not be saved. What you typed is still here, so try again."
- "That month was not found."
- "That could not be deleted. Try again."
- Line checks (from `lib/budget.ts`): "Give every line a name.", "Amounts cannot be negative.", "That amount is too big.", "Give every line an amount.", "Pick a month.".

### States

- **Loading**: the page is rendered by the server; no loading state is shown.
- **Empty**: starter lines, the "Nothing is saved for…" note, and the empty saved-months note.
- **Error (read)**: the page error line; no sheet.
- **Error (save or delete)**: the server message in the message line; typing is kept.
- **Success**: "Saved." or "Deleted."; the saved-months list and summary update.

### Actions

- **Change month**: switches the sheet; unsaved typing for each month is kept.
- **Add / remove a line**: changes the sheet only until saved.
- **Save this month**: saves the lines of that month (lines without an amount are left out).
- **Copy last month**: fills the sheet from the latest saved month; nothing is saved until "Save this month".
- **Delete this month**: two taps; removes the month and its activity entry.
- **Open a saved month**: choose it from the list.

### Data on this page

See [data.md](data.md) for the month and line fields.

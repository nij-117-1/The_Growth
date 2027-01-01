# Money Practice Month: flow

## Pages and order

1. **Practice month** at `/money/practice`. The only page in this app.

The month has five steps, in this order:

1. **Pay day**: put the money into savings, pay the card down, or keep it all for spending.
2. **Week 1: food**: plan meals and shop once, or takeaways most nights.
3. **Week 2: a message**: ignore it and report it, or send it.
4. **Week 3: a surprise**: repair the phone, or buy a new one.
5. **Week 4: a night out**: go with a 60 limit, go with no limit, or invite them round.

Branches:

- **A choice makes the money run out**: the shortfall goes onto the card, and the statement and the end screen say so.
- **Undo**: goes back one step. A save that is still running for the old month is ignored.
- **Play again**: clears every choice and starts the month again.
- **Save fails at the end**: an error block with "Try again" keeps the choices.

## Page spec: Practice month (`/money/practice`)

### Identity

- Route: `/money/practice`.
- Source: `webui/src/app/(authenticated)/money/practice/page.tsx` (server component). Client component: `webui/src/features/money/components/PracticeMonth.tsx`.
- Route group `(authenticated)` is removed from the address.
- Metadata title: "Practice month | Money".

### Purpose

Let the person feel how everyday choices move a small budget, with no real money and no advice.

### Layout regions

1. Header: the page title with its icon, the subtitle, and the money tab bar.
2. Right side (desktop) or top (phones): "Month statement" card, with one line per choice.
3. Balances strip: three figures in a row.
4. The invented-person note.
5. Step card: step count and progress bars, the latest note, the step heading, the story, the choices, and "Undo last choice".
6. Footnote: the general-information notice.

### On-screen text

Header:

- Title: "Practice month"
- Subtitle: "Live one invented month. Make the choices and watch the balance."
- Tab bar label "Money": "Start", "Practice month", "Calculators", "My budget".

Month statement (aside, labelled "Month statement"):

- Heading: "Month statement"
- Empty: title "No choices yet". Text: "Each choice prints one line here, with the money left after it. For example: Pay day, put it into savings, 100 to savings, 600 to spend."
- Each line: the step name, the change (for example "−160" or "100 to savings"), the choice label, and "{amount} to spend".

Balances (labelled "Balances"):

- "To spend", "Savings", "Card debt" with their values.

Invented-person note: "Invented person and amounts. Asha started with 100 saved and 400 on a card."

Step card:

- Progress text: "Step {n} of 5" while playing, or "Month over, 5 steps" at the end.
- Latest note (shown in a status line): the note of the last choice made.
- Step heading and story (per step, see the list below).
- Choice buttons, in a list labelled "Choices". Each button shows the choice label and the money effect before it is picked. With no money effect: "No cost".
- "Undo last choice" (shown after the first choice).

The five steps (from `practice.ts`):

- "Pay day": "Asha is paid 2,000 (the payslip says 2,450 before 450 of tax and deductions). Rent and bills of 1,300 go out today. There is 700 left." Choices: "Put it into savings now" (100 to savings); "Pay the card down now" (150 off the card); "Keep it all for spending and see" (No cost).
- "Week 1: food": "The cupboards are empty." Choices: "Plan meals and shop once" (−160); "Takeaways most nights" (−300).
- "Week 2: a message": "“Turn 200 into 2,000 in a month, guaranteed. Only today.”" Choices: "Ignore it and report it" (No cost); "Send it" (−200).
- "Week 3: a surprise": "The phone Asha needs for work breaks." Choices: "Repair it" (−90); "Buy a new phone" (−600).
- "Week 4: a night out": "Friends invite Asha out." Choices: "Go, with a 60 limit" (−60); "Go with no limit" (−180); "Invite them round instead" (−25).

Each choice also gives a note after it is made. Examples: "Saving first means the month is planned around what is left."; "The money is gone. It was a scam: guaranteed high returns and a deadline are the warning signs."; "A large unplanned cost. Waiting a day before buying often changes the choice." The full notes are in `practice.ts`.

End of month (replaces the step card):

- Heading: "Month over".
- Text, one of two: "The money ran out, so {amount} went on the card. Try again and see which choice changes that most." or "Asha reached the next pay day without borrowing, with {amount} left over."
- Added when interest applies: " The card charged {amount} interest this month."
- Biggest spend (when any spend was made): "Biggest spend: {choice}, {amount} ({step})."
- Save states: "Saving this month to your activity log"; "Saved to today's activity log."; the failure text "This month could not be saved to your activity log. Your choices are still here, so try again." with "Try again".
- Buttons: "Play again", "Build this into My budget".

Footnote (from `topics.ts`): "General information, not financial, tax or legal advice. AI can be wrong. Rules differ by country, so check your country's official source."

### States

- **Loading**: the page is drawn on the server; there is no separate loading text for the month.
- **Empty (no choices)**: the statement shows "No choices yet" and the first step is shown.
- **Playing**: each choice updates balances, statement and the latest note at once.
- **End**: the end screen above. "Saving this month…" while the save runs.
- **Error (save fails)**: the error block names the failure and offers "Try again", which saves the same five choices again.
- **Success**: "Saved to today's activity log."

### Actions

- Each choice button: records the choice and moves to the next step. Not destructive; the choice can be undone.
- "Undo last choice": removes the last choice. No confirm; it can be repeated.
- "Play again": clears every choice. No confirm.
- "Try again" (after a failed save): saves the same choices again.
- "Build this into My budget": link to `/personal/budget`.
- Tab bar links: to the other money pages.

### Data on this page

See [data.md](data.md). The only saved item is the activity entry.

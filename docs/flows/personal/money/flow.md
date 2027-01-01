# Money (first step): flow

## Order of use

1. The person opens `/personal/money-first-step`.
2. They read the intro and answer the first question with Yes, No or Not sure.
3. If the answer is Yes, the next question appears. If it is No or Not sure, the walk stops.
4. The result card shows the first step, the reason, and a button to the money page.
5. The person can change the last answer, start again, or add a money path to the Path map.

### Branches

- **Yes to all eight**: the result is "Start investing carefully" (no "Because you answered…" line).
- **A No or Not sure at question N**: the result is that question's ladder; the walk stops there.
- **Not sure**: counted the same as No; the text under the buttons says so.
- **Change last answer**: removes the last answer and shows that question again.
- **Start again**: clears all answers.
- **Money path already exists**: the server returns the path without adding a second one; the page shows "Your money path is ready."
- **Path limit reached**: the message "You can keep 10 paths. Delete one on the Path map first." appears.

## Page spec: Money (first step)

### Identity

- Route: `/personal/money-first-step`
- Source: `webui/src/app/(authenticated)/personal/money-first-step/page.tsx`, with `webui/src/features/money/components/MoneyShell.tsx` and `StartCheck.tsx`.
- Route group: `(authenticated)`. Real URL without it: `/personal/money-first-step`.
- Component type: server page. Client part: `StartCheck`.
- Page title (from the metadata): "Money". On-page heading: "Money".

### Purpose

Help a person see where to start with their money, without entering any amounts, and keep that first step in their path map if they want.

### Layout regions

1. Heading block: "Money" and the intro line.
2. Tab row: Start, Practice month, Calculators, My budget.
3. "Where do I start?" card: the intro, the progress line and bar, the question or result, and the buttons.
4. "Make it a goal" card: a short line and the add button or the result.
5. Shared money note at the bottom.

### On-screen text

Sources: `webui/src/features/money/components/MoneyShell.tsx`, `StartCheck.tsx`, `webui/src/features/money/lib/check.ts`, `webui/src/features/money/lib/topics.ts`, `webui/src/features/money/actions.ts`, `webui/src/app/(authenticated)/personal/money-first-step/page.tsx`.

- Heading: "Money". Intro: "Find your first step, then practise before using real money."
- Tabs: "Start", "Practice month", "Calculators", "My budget". Navigation label: "Money".
- Card heading: "Where do I start?"
- Intro before the first answer: "Answer one question at a time. No amounts, and nothing is saved. For example, a no to the first question gives Know where your money goes."
- Intro after the first answer: "No amounts, and nothing is saved. Stop at the first no to get your step."
- Progress line while asking: "Question N of 8". Finished: "Stopped at question N of 8" or "All 8 questions answered". Progress bar label: "Questions answered". Value text: "N of 8 answered".
- The eight questions:
  1. "I know roughly what I spent last month"
  2. "My money usually lasts until the next pay day"
  3. "I pay every bill and debt minimum on time"
  4. "I have no card or loan debt that grows from month to month"
  5. "I could pay a surprise bill without borrowing"
  6. "I can explain each line on my payslip"
  7. "I know whether I must file a tax return, and by when"
  8. "I know the difference between saving and investing"
- Answer group label: "Answer for: " followed by the question. Buttons: "Yes", "No", "Not sure".
- Under the buttons: "Not sure counts as no. You start one step earlier, to be safe."
- Back button: "Back to the last question".
- Result: "Your first step" (small label), then the ladder title, then the reason.
- Reason line (when stopped at a question): "Because you answered no or not sure to: “{question}”".
- Ladder titles and reasons:
  - "Know where your money goes" — "Once you can see what comes in and goes out, every other step gets easier." Button: "Open My budget".
  - "Save for surprises" — "A small cushion means a surprise bill does not turn into debt." Button: "Open My budget".
  - "Get out of costly debt" — "Debt that grows each month costs you more the longer it stays." Button: "Open Calculators".
  - "Understand your pay and tax" — "Knowing what is taken from your pay, and why, stops nasty surprises." Button: "Open Practice month".
  - "Start investing carefully" — "You already cover the basics, so you can start small and learn as you go." Button: "Open Calculators".
- Result buttons: "Change last answer", "Start again".
- Goal card heading: "Make it a goal". Line: "Adds a money path beside your other paths. The one you are working on stays selected."
- Add button: "Add a money path"; while sending: "Adding".
- Success: "Your money path is ready." with the link "Open the path map".
- Failure: the server's message, or "Could not reach the server. Try again.". Server messages: "Could not add the path. Try again." and "You can keep 10 paths. Delete one on the Path map first.".
- Shared note: "General information, not financial, tax or legal advice. AI can be wrong. Rules differ by country, so check your country's official source."

### States

- **Empty (no answers yet)**: the first question, "Question 1 of 8", and the intro for a first visit.
- **In progress**: the next question, with the count.
- **Stopped**: the result card.
- **All yes**: "All 8 questions answered" and the "Start investing carefully" result.
- **Loading**: none for the walk (it is instant). While adding the path the button shows "Adding" and is disabled.
- **Error**: the message under the goal card in red.
- **Success**: the "Your money path is ready." status and the Path map link.

### Actions

- **Yes / No / Not sure**: records the answer and moves on or stops. Nothing is saved.
- **Back to the last question**: removes the last answer.
- **Change last answer**: same as above, from the result.
- **Start again**: clears all answers.
- **Place button** (for example "Open My budget"): a link to that page. No save.
- **Add a money path**: one server action. It adds a path with the goal "Look after my money" and the field "Money". If a path with that goal already exists, nothing is added. Undo: none on this page; the path can be deleted on the Path map.

Focus moves to the new question or result after each answer, so a screen reader announces it.

### Data on this page

See `data.md`: only the money path, when added.

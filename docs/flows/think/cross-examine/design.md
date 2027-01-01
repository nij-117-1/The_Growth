# Cross-Examine: design

## Layout

Desktop
- The mode choice and the case set-up row sit at the top of a wide column (about 6xl).
- Find the liar: three witness panels side by side, with the evidence list beside or below them and the accusation tray in a card.
- Be the liar: the secret, the evidence, and the story form in the first column; the questions and the verdict in the second.
- The "How a round goes" card sits at the top before a case starts.

Phone and tablet
- Everything stacks in one column. The witness panels stack; the tray appears below the witness panels.
- Touch targets are at least 44 pixels tall (`min-h-11`) on phones, including the choice buttons and "Accuse".
- The question box and the answer box are full width.

## Patterns

- **Choice groups** (`shared.tsx`): buttons in a labelled group for "Setting", "Level", "Mode", and "How sure are you?".
- **Witness panels** (labelled sections): each witness has a name, the statement list, a question box, and an "Ask" button.
- **Progress chips** (`ol` "Progress"): one chip per claim or step, showing done, current, or to come.
- **Accusation tray** (card): the picks, the progress, and the "Accuse" button.
- **Reveal card**: the truth and the key, with witness labels and markers ("(the lie)", "· Breaks the lie").
- **Countdown** (`Countdown`, Be the liar): a visible timer for each answer, with the question label.
- **Two-tap button**: "New case" when a case is unfinished.
- **Disclosure**: "Finished cases in this session (n)" is a native details element in the mode view.

Where each appears
- Choice groups: the set-up row (both modes), the "How sure" choice (tray only).
- Countdown: Be the liar, while an answer is due.
- Reveal: after an accusation (Find the liar) or a verdict (Be the liar).

## Colour roles

- **Primary action**: the filled primary button ("Accuse", "Answer", "Start questioning", "Next case").
- **Secondary action**: the outline button ("Ask", "Try again").
- **Marker**: "Breaks the lie" and "(the lie)" use the primary text colour.
- **Muted text**: the example notes, the counter, and the status lines.
- **Error**: the destructive text colour, with role "alert".
- **Warning**: "This case is not finished. Tap again to replace it." is muted text, with the two-tap label as the action.

## Type and spacing

- Heading: 20px on phones, 24px from the small breakpoint, bold.
- Field text: 16px on touch sizes (the Think layout sets this).
- Witness and reveal text: 14px (`text-sm`).
- Spacing: 4 units between sections; 2 units between witness panels on phones.

## Interaction rules

- **Confirm or undo**: "New case" needs a second tap when a case is unfinished. "Accuse" ends the case and cannot be undone. Questions cannot be taken back.
- **Limits shown**: "Questions left: {n} of 6" and "Question {n} of 6" show how many are left; the answer box has a maximum length (400 characters).
- **Time limit**: the answer countdown (90 seconds) sends what is typed when it ends. The learner sees it counting.
- **Keyboard**: every choice, question box, and button is reachable by keyboard; the "Accuse" button is linked to the tray hint by `aria-describedby`.
- **Screen readers**: status text uses `role="status"`; errors use `role="alert"`; witness sections use the witness name as the label; the progress list is labelled.
- **Reduced motion**: not checked.
- **AI label**: the verdict note says "An AI judges this and can be wrong."

## Exceptions to webui/AGENTS.md

- The witness panels and reveal use sections with lists rather than the cards layout. The output is short and structured; AGENTS.md allows this.
- The countdown on Be the liar sends the answer when time runs out. This is a deliberate timed rule stated in the intro text.
- Layout at phone widths, contrast, and the countdown were not run in a browser.

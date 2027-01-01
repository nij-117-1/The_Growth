# Think Drills: design

## Layout on desktop

- Hub: a centred column, at most 6xl wide.
  - Top: the title and tagline.
  - Row of drills: on wide screens, the "Today" panel takes two of five columns, and the skill board takes three. The skill board is a grid of four cards.
  - Below: the tool directory in three columns on wide screens, two on medium screens.
- Drill page: a centred column, at most 2xl wide.
  - Question card on its own, with the marks for the set across the top.
  - Answer options in a two-column grid.

## Layout on a phone

- Hub: one column. The "Today" panel comes first, then the four skill cards (two columns from the small breakpoint up), then the directory in one column.
- Drill page: full width. Options stay in two columns. The Next button is full width.
- Touch targets: links and buttons are at least 44px tall (`min-h-11` or `h-11`). Answer buttons are at least 56px (`min-h-14`).

## Patterns

- **Card**: the Today panel, the skill cards, the question card, and the start card.
- **List**: the tool directory, with dividers between rows. The result list of "Look back" items.
- **Form**: the typed digit answer (one field and one button).
- **Dialog**: none. No modal is used in this app.
- **Tab**: none.
- **Marks row**: one small box per question across the top. Filled and ticked for right, outlined and crossed for wrong, outlined for the current question, and grey for the rest.
- **Level ladder**: five steps per skill, shown on the skill cards and the start screen.

## Colour roles

Colour comes from theme tokens. The roles used:

- **Primary action**: the default button and the Today panel's border.
- **Correct answer**: the accent background on the right option, and the filled primary marks.
- **Wrong answer**: the destructive border on the chosen wrong option, and the destructive cross on a missed mark.
- **Suggested**: the accent pill on the suggested skill.
- **Muted text**: descriptions, captions, and hints.
- **Focus ring**: the ring token on every link, button, and option.

No raw colour codes are used in this app's components.

## Type and spacing rules the code relies on

- Page title: bold, 2xl, tight tracking.
- Card headings: semibold, xl on the Today panel, lg on the directory.
- Body text: small (sm) for descriptions and hints. Answer options: base.
- Maths and digit text: monospace, so digits line up.
- Spacing between cards: 3 to 6 units, depending on the block.

## Interaction rules

- **Destructive actions**: none in this app. No delete or reset button exists.
- **Progressive disclosure**: the "Look back" list is a native disclosure, closed until the person opens it. The missed questions are inside it.
- **Keyboard**:
  - Number keys 1 to N answer the question when focus is in the question card.
  - Focus moves to the question prompt when a new question appears, and to the result heading when a set ends.
  - Every link and button has a visible focus ring.
- **Screen reader**:
  - The score, feedback, and the "Right." or "Not quite." line sit in a live status region.
  - The save alert uses the alert role.
  - The marks row has a hidden text summary ("{right} right out of {total} answered so far.").
- **Reduced motion**: the hub links turn off their colour transition when reduced motion is set.
- **Memory study step**: counts down only when the untimed option is off. The person can always hide it early.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The hub shows its tools as a compact directory of rows in columns, not as cards. The code marks this as a design choice: "the other tools as a compact three column directory, not cards" (`ThinkHub.tsx`, header comment).
- The hub puts one "Today" panel beside a skill board with level ladders and a 14-day practice strip. The code marks this as an adopted design (`ThinkHub.tsx`, header comment, design-lab, 2026-12-30).
- The trainer uses number keys to pick answers, shows marks for the set across the top, and lets the person look back at missed questions when the set ends. The code marks this as an adopted design (`Trainer.tsx`, header comment, design-lab, 2026-12-30).
- The trainer has no "Retry save" button for a failed answer save. It shows the alert and lets the person keep going. The reason given in the code is "You can keep practising", so a failed save does not stop a set.
- The hub and trainer do not use a card for each tool. These two points are the same exception as above.

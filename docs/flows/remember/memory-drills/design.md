# Memory Drills: design

## Layout on desktop

- Hub: a heading and intro, then the "Next up" card (full width with the Start button to its right), then a grid of drill cards (two columns from small screens, three from large screens).
- Drill: a centred column. The start screen stacks the level line, the steps, and the example box. The study phase shows the items in a grid. The result shows marks in a list beside the level change.
- Recent rounds sit below the round panel as score bars.

## Layout on a phone

- Hub: "Next up" full width, with the Start button full width. Drill cards stack in one column. Each card is at least 44 px tall.
- Drill: one column; the Start and Hide and recall buttons are full width.
- The word and digit grids reduce to fewer columns. Digits are shown with `break-all` so long strings wrap.

## Patterns

- **Card**: drill cards on the hub; the "Next up" card; the round panel.
- **List**: numbered steps on the start screen; the shopping list; the result marks.
- **Form**: the recall form (text box or one field per name); the "use it on something of yours" form.
- **Progress bars**: recent rounds. The text carries the meaning; the bar is decoration.
- **Disclosure**: "Now use it on something of yours" is a collapsible section, closed by default.

## Colour roles

- **Primary action**: Start and Check my answer.
- **Success**: "Right" marks (no special colour role in the text; the word carries it).
- **Warning**: "Missed" marks and the save-failure line.
- **Muted text**: level lines, hints, and the study clock.

Raw colours are not recorded here.

## Type and spacing

- Hub heading: large and bold on wider screens.
- Digits use a monospaced font and large size.
- Spacing between round sections is about 4 units.

## Interaction rules

- **Destructive actions**: none in the drills. Deleting a palace is on the palace page.
- **Progressive disclosure**: the "use it on something of yours" box is collapsed until opened. The example on the start screen is labelled "Example, not your drill".
- **Keyboard**: the focus moves to the round heading when a phase changes (`focusOnMount`). The Check button submits the form.
- **Screen readers**: the round section has the label "Round". Status lines use `role="status"`. Marks say "Right" or "Missed" in text, not only by colour.
- **Reduced motion**: the study clock updates in place; no animation is required to use it.

## Exceptions to webui/AGENTS.md

- The code comment says the hub uses one "Next up" drill with a single Start button above the full list. The reason given: the first step is one tap on desktop and phone. This is a deliberate layout choice.
- The drill starts without a separate confirmation. No reason is written in the code; this is noted as a choice, not a rule.
- Open question: `webui/AGENTS.md` was not compared line by line.

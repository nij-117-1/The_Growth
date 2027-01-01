# Memory Palace: design

## Layout on desktop

- A centred column with a maximum width of `max-w-2xl`.
- Header: heading and blurb on the left, the level pill on the right.
- Palace list: one card per palace. Stops appear as a row of numbered chips.
- Form: stacked fields; the buttons sit in a row beneath.
- Walk: one stop shown large, with the previous and next buttons beside it. Recall shows the stops as a single-column numbered list, one text field per stop. The result shows its marks in a two-column grid from small screens up.

## Layout on a phone

- The header wraps; the level pill moves below the heading.
- Each palace card stacks its buttons. The Train and Edit buttons are full-height (44 px).
- The walk shows one stop at a time; the buttons can flex to fill the row.
- Recall keeps the same single column of stop fields.

## Patterns

- **Card**: each palace, and the result section.
- **List**: the numbered stops (chips on the list; a numbered single column when recalling; a grid for the marks).
- **Form**: the name and places fields, with a live hint.
- **Disclosure**: "How the technique works" is a collapsible box (open when there are no palaces).
- **Empty state**: one icon, one title, one sentence, two buttons.
- **Progress bar**: stop progress during the walk.

## Colour roles

- **Primary action**: Train, Save palace, Next place, Check my answer.
- **Secondary action**: Edit, Previous stop.
- **Destructive**: the delete button after the first tap.
- **Success / warning**: "Right" and "Missed" marks are carried by text; colour supports them.
- **Muted text**: last-walk lines, hints, and explanations.

## Type and spacing

- Heading: large and bold on wider screens.
- The item being pictured is shown in very large bold text (`text-3xl`).
- Chips use small text; the number on each chip is in a muted, tabular style.

## Interaction rules

- **Destructive actions**: deleting a palace needs two taps. The first tap changes the button to "Tap again to delete <name>".
- **Undo**: none for deletes. Walk results are kept on the palace until the next walk.
- **Progressive disclosure**: the form opens on demand; the technique box is collapsed once you have palaces.
- **Keyboard**: the focus moves to the result heading when the result appears. The name field is a normal input; the places field is a text area where Enter adds a line.
- **Screen readers**: the walk section is labelled "Walking <name>"; the stop progress bar has a value text ("Stop N of M"); marks say "Right" or "Missed" in words.
- **Reduced motion**: no required motion.

## Exceptions to webui/AGENTS.md

- The code comment says the empty state offers a one-tap starter palace ("My flat") so the first palace takes two taps. This is a deliberate first-use choice.
- Deletion uses a two-tap inline confirm rather than a dialog. No reason is given in the code beyond the pattern itself.
- Open question: `webui/AGENTS.md` was not compared line by line.

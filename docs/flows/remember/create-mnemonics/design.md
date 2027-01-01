# Create mnemonics: design

## Layout on desktop

- Header at the top, then the form in one column and the result below it.
- The form is stacked: facts field, technique picker with its guide line, then the submit button.
- The result shows the explanation first, then hooks (as collapsible cards, one per concept), then the plan with its calendar block beneath.

## Layout on a phone

- Everything is a single column. The example buttons sit in a row that wraps.
- The technique guide line wraps below the picker.
- The result's hook cards are full width; the plan steps stack.

## Patterns

- **Form**: a long text field, a picker, and a submit button.
- **Card**: each hook is a collapsible card (`MarkdownContent` with the cards layout).
- **List**: the retention plan as numbered steps with checkboxes.
- **Example chips**: two example buttons under the form.
- **Empty state**: one icon, a title, and one sentence.
- **Confirm**: Reset asks before it clears.

## Colour roles

- **Primary action**: Create Mnemonics, Save for revision, Download calendar.
- **Step done**: the step's number badge changes colour when the step is ticked (the checkbox is the actual control).
- **Muted text**: the guide lines, hints, and explanations.
- **Error**: the message line under the form or the result.

## Type and spacing

- Page heading: large and bold on wider screens.
- Hook concepts are headings inside the cards.
- Explanations are body text.

## Interaction rules

- **Destructive actions**: Reset asks to confirm (`confirmReset`). Clear removes the result from view; the saved set is not affected.
- **Undo**: a saved set is deleted from Spaced Revision, not here.
- **Progressive disclosure**: the hooks can be hidden for recall ("Test myself"). The calendar download appears with its date field.
- **Keyboard**: the form is a normal form (see the page component for submit behaviour; not traced further).
- **Screen readers**: status and busy messages are announced; the plan steps are an ordered list.
- **Reduced motion**: no required motion.

## Exceptions to webui/AGENTS.md

- The code comment says the example buttons fill and run the example at once, so the first result takes one tap. This is a deliberate choice.
- The "Test myself" toggle hides the hooks on screen instead of a separate quiz screen. Reason given: recall practice without leaving the page.
- Open question: `webui/AGENTS.md` was not compared line by line.

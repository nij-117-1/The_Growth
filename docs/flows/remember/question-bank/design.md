# Question Bank: design

## Layout on desktop

- A centred column. The maximum width of the bank page was not confirmed from its component; the one-question page's not-found panel uses `max-w-2xl`.
- The bank page stacks: heading with the quiz link, the generate section (collapsible), the add section (collapsible), the search and filter row, the topic shelves, then the list.
- The question list is a stack of rows, each with its topic and due text on the side.

## Layout on a phone

- Heading and quiz link stack. The quiz link is full width.
- Search and filter stack in one column.
- The pager sits on one row: Previous, the page text, Next.
- One question: the show and edit buttons sit in a row; the delete button is on its own line.

## Patterns

- **Collapsible section**: the generate and add forms, and each topic shelf. Each summary is at least 44 px tall.
- **Form**: the generate form (text area, topic field, selects, example button); the add form.
- **List**: the question list, 10 per page.
- **Empty state**: one icon, a title, and a short text with an example.
- **Confirm panel**: the delete confirm appears as a panel under the question, with the question's text in it.
- **Badge**: topic labels and the question's type.

## Colour roles

- **Primary action**: Generate questions, Add question, Save changes, Start quiz.
- **Destructive**: the delete confirm (a tinted panel with the destructive style on its button).
- **Muted text**: due dates, counts, hints, and the notice line.
- **Warning**: validation messages (for example, the question under three characters).

## Type and spacing

- Page heading: bold and tight.
- Answers are shown as Markdown text.
- Field hints are small and muted.

## Interaction rules

- **Destructive actions**: delete needs two steps. The confirm names the question and says "This cannot be undone."
- **Undo**: none. Edits and deletes are final; the confirm is the only guard.
- **Progressive disclosure**: the generate section is closed once the bank has questions; the add section is closed by default; the topic shelves are closed; the answer is hidden until Show answer.
- **Keyboard**: the answer and recall areas work with the keyboard; a status line tells you when a save is done.
- **Screen readers**: the edit form has an accessible name ("Edit question"); the confirm panel is a labelled group ("Confirm delete"); the pager has a labelled navigation ("Question pages").
- **Reduced motion**: the collapsible arrow turns with a transition; the page works without it.

## Exceptions to webui/AGENTS.md

- The generate section is a collapsible panel that closes once the bank has questions. The code comment says this puts the list first. This is a deliberate layout choice.
- Delete uses an inline confirm panel, not a dialog. No reason beyond the pattern is given in the code.
- Open question: `webui/AGENTS.md` was not compared line by line.

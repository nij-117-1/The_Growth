# How to Be 1%: design

## Layout

Desktop (from `lg`):

- Start page: two columns. The guide (how a path works) or the saved paths sit on the left; the start form sits on the right.
- Workspace: the today card sits above the two views; the chat or the plan fills the main column; the journey strip sits at the top.

Phone and narrow screens (below `lg`):

- Start page: with no saved paths, the guide comes after the form (`max-lg:order-last`). With saved paths, the list comes first.
- Workspace: one column. The view switch is a two-button group above the content.

The phone layout was not run in a browser; stacking beyond the classes noted above is not described.

## Patterns

- Shared page header (`PageHeader`) at the top of the start page.
- Form sections: each group of fields sits in a titled section with a one-line description.
- Chip choices: level and hours choices are toggle chips with `aria-pressed`.
- Two-button view switch: "Coach" and "Plan", outlined or filled to show the current view.
- Chat log and composer: a message list with a fixed composer below.
- Plan sections: each section is a block with its title, Markdown text and an edit control.
- Diff view: "Before" and "After" for each changed section.
- Status lines: inline notices with `role="status"`.
- Check-in strip: seven day marks and one main button.

## Colour roles

- Primary action: "Start coaching", "Build my plan", "I did it today" (filled primary).
- Secondary action: "Back to paths", "Edit answers", "Ask the coach" (outlined).
- Selected chip: primary tint with a primary border (`aria-pressed` styling).
- Practised day mark: filled primary; unpractised: muted with a border; today: a ring.
- Destructive: the delete button in the dialog.
- Muted text: hints, the "(optional)" label, the version source lines.

## Type and spacing

- Page title from the shared header; section titles as card headings.
- Field text at touch size on phones (the learning layout rule).
- Markdown in plan sections, with short paragraphs and bullets.

## Interaction rules

- The coach asks at most one follow-up question per reply (a prompt rule).
- Nothing in a plan changes until the person accepts a proposed section.
- Every AI plan and proposal is labelled as AI-generated on screen.
- Delete asks first and says that the path, its chat and its practice days are removed.
- Checking in is one tap and undoable with the same button.
- Timeouts say what may have happened: "Stopped waiting. The server may still finish. Reload this path to see what was saved."

## Exceptions to the project UI rules (webui/AGENTS.md)

The start page is marked as an adopted design in its code. The reasons given there:

- A two-column start on desktop puts how a path works, or the saved paths, beside the form.
- The shared page header is used.
- Each path has a guided progress strip.

The design note does not list the exceptions against the rules in detail; this document records only the three points above.

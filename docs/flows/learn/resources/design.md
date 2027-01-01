# Resources: design

## Layout

Desktop: the form on one side and the result on the other, with the history below or beside them. The phone layout was not run in a browser; the stacking is not described here.

Phone and narrow screens: one column; the form first, the result below it.

## Patterns

- Mode tabs: two choices with a hint line, shown as a segmented control. The selected choice has a primary border and a light primary tint.
- Example starters: a row of example buttons that fill the fields.
- Form fields: labelled fields with the required messages under them.
- Result cards: one card per resource, each with collapsible detail sections ("Before you start", "How to get it").
- Badges: "From web search" and "Unchecked link" mark where a link came from.
- Refine group: three buttons under the result.
- History list: the last 10 runs.

## Colour roles

- Primary action: "Search & Suggest" and "Suggest Resources" (filled primary).
- Selected mode tab: primary border and light primary tint, with a bold label.
- Saved: the secondary tint when saved; outlined when not.
- Done: the result card's done control.
- Warning: the "Unchecked link" badge (a caution tint), and the fallback note.
- Muted text: hints, mode notes, and the "Optional" hint line.

The code uses theme tokens; no raw colours were read in these files.

## Interaction rules

- The mode is chosen before the run, and the mode note under the button says what is sent.
- Nothing is sent when an example is filled; the person presses the button.
- Each run says whether it searched or not: a badge marks web-found links, and the fallback note marks AI-only results.
- Links open in a new tab and are labelled as such.
- Saved and done states are kept per resource, in the history.
- Failed runs keep the inputs.
- "Busy" lines say what is happening and that the inputs stay on screen.

## Exceptions to the project UI rules (webui/AGENTS.md)

No exception is recorded in the files read. The page carries no "adopted design" note.

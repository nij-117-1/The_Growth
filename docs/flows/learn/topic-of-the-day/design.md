# Topic of the Day: design

## Layout

Desktop:

- List page: the today panel (one row per area with its "Get today's topic" button), the last-seven-days strip and the list of areas.
- Area page: the area heading and its topics as a list, with the selection toolbar above the list.
- Form page: a centred column (`max-w-5xl`) with the fields in order: broader topic, focus, level, context, instructions, then the button.
- Topic page: the topic's sections in reading order, with the done control near the top and the focus editor beside it.

Phone and narrow screens: one column on every page. The phone layout was not run in a browser; stacking beyond the single column is not described.

## Patterns

- Cards: the start card and each area.
- Day strip: seven day marks in an ordered list, labelled "Last seven days".
- Streak line: a flame icon with the streak text and "{n} of 7 days studied".
- Selection toolbar: "Select", "Select all", "Clear selection", "Delete selected".
- Dialogs: confirmations for deleting an area, topics or one topic; the rename dialog.
- Topic sections: short headed blocks in a fixed order.
- Inline notices under the action that failed.
- Draft: the form keeps its answers when a request fails and after a reload (browser draft).

## Colour roles

- Primary action: "Get today's topic", "Get topic of the day", "Save broader topic", "Save focus" (filled primary).
- Secondary action: "Edit focus", "Cancel", "Reset topic form" (outlined or ghost).
- Done: the done control and "Studied today" use the success tint; "Study today" uses a muted tint.
- Streak: the flame is primary when the streak is above zero; muted otherwise.
- Day marks: studied days filled with the primary colour; other days muted with a border; today with a ring.
- Destructive: the delete buttons in the dialogs.
- Muted text: hints, "(optional)", the "Loading…" lines.

The code uses theme tokens; no raw colours were read in these files.

## Type and spacing

- Area name and topic title as page headings.
- Section titles on the topic page as small headings.
- Field text at touch size on phones (the learning layout rule).

## Interaction rules

- "Get today's topic" is one tap; the panel shows "Choosing…" while the topic is made.
- Topics are labelled as AI-generated in the form note: "Choose a focus and a level…" and "Topic of the day saved." The topic page does not carry an explicit AI label in the read strings (see requirements).
- Deleting asks first. Deleting an area or topics names what goes.
- Mark done is one tap and can be undone by tapping again.
- Focus edits change only the focus text, and the page says so.
- Slow requests can be stopped; the person is told what may still happen.

## Exceptions to the project UI rules (webui/AGENTS.md)

No exception is recorded in the files read. The page carries no "adopted design" note.

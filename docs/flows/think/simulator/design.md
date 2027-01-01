# Virtual Simulator: design

## Layout

Desktop
- Library: the simulator cards in the main column; the session list and the create form in a side column.
- Session: a two-column area. The task panel is on the left (it is the primary area on small screens, reached by the switch), and the terminal is on the right with the transcript filling the height of the window.
- The terminal has a fixed height on small screens (based on the window height minus the navbar).

Phone and tablet
- A two-part switch ("Task" and "Terminal") at the top of the session view; only one part shows at a time below the large breakpoint. The switch shows "Task · finished" when the task is done.
- The input box and the "Send" button stay at the bottom of the terminal.
- Touch targets are at least 44 pixels (`min-h-11`), and shrink to 36 pixels from the small breakpoint.
- The example-input chips scroll sideways on small screens instead of wrapping.

## Patterns

- **Simulator card** (in the library): name, field, summary, the difficulty note, and buttons (Start, Turn off / on, Delete).
- **Two-tap button** (`TwoTapButton` style): "Delete" for a simulator, "Close" in the create form, "Stuck? Show solution" and "Delete this session" in the session view. The first tap changes the label.
- **Disclosure-like sections**: "Turned off (n)" is a list under a heading; the debrief is a separate section.
- **Transcript** (ordered list, `aria-label` "Session history"): each input and output as a turn, with "You:" hidden text for screen readers.
- **Example chips** (group "Example inputs"): buttons that fill the input box.
- **Draft review** (create form): labelled fields with the drafted text, shown as read-only text, before saving.
- **Notice** text (status region) after a change, for example after a simulator is turned on.

Where each appears
- Two-tap: simulator delete, create-form close, and solution.
- Example chips: session view, above the input box.
- Draft review: create form only.

## Colour roles

- **Primary action**: the filled primary button ("Start", "Send", "Next task", "Save and start").
- **Secondary action**: the outline button ("Compare with an expert", "Hint", "Turn off").
- **Muted text**: captions and notes ("Written by AI. Check important details against a trusted source.", "Add at least 10 characters.").
- **Error**: the destructive text colour, in `ErrorNote` and in the role "alert" notices.
- **Turned-off simulator**: shown in the "Turned off" list with muted text.

## Type and spacing

- Title: about 20px on phones, 24px from the small breakpoint.
- Field text: 16px on touch sizes (from the shared Think layout).
- The transcript uses a monospace-style or body text size (not checked against a style token).
- Spacing: 4 units between cards; 2 units between the task buttons.

## Interaction rules

- **Confirm or undo**: deleting a simulator and discarding a draft need a second tap that names the object ("Tap again to delete {name}", "Tap again to discard this simulator draft"). Solution ends the task only after a second tap.
- **Progressive disclosure**: the "Turned off" list is separate; the debrief appears only after it is written.
- **Keyboard**: Enter sends the input and Shift+Enter adds a line (shown only on pointer-fine devices); the hint under the input is hidden on touch devices.
- **Screen readers**: the current task is a labelled region; the transcript is a labelled list; errors use `role="alert"`; the session switch is a labelled group.
- **Reduced motion**: not checked.

## Exceptions to webui/AGENTS.md

- The session has two switchable parts on small screens. This is a reasoned choice (the transcript needs the full height), not a rule exception.
- Layout at phone widths, contrast, and keyboard use were not run in a browser.

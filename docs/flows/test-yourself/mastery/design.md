# Mastery: design

This file describes how Mastery looks and behaves. The project rules are in `webui/AGENTS.md` (section "UI and UX rules").

The app carries an "Adopted design (design-lab, 2026-12-30)" comment in `MasteryApp.tsx`. Its differences from the defaults are listed at the end as exceptions.

## Layout on desktop

- **Page width**: a centred column, about 5xl wide (`max-w-5xl`). Inside it, the exam, room, sources and mistakes views use about 3xl (`max-w-3xl`), so long questions stay readable.
- **Field row**: the field select, then "Manage fields", on one line.
- **Progress line**: a row of three counts above a thin bar, under the field row.
- **Next step card**: one row. The text sits on the left and the one button on the right (from the `sm` breakpoint).
- **View tabs**: a wrapping row of five buttons under the card.
- **First run**: one card with the name box and buttons in a row, and the three steps in a row of three (from `sm` up).
- **Topic cards**: a grid of two columns from `sm`, three from `lg`.
- **Exam verdict**: one card, with the three parts stacked.

## Layout on a phone

- **Single column**: the field select and "Manage fields" wrap onto two lines if needed.
- **Name box and add buttons**: stacked (the `sm:flex-row` rule applies from `sm` up).
- **Next step card**: the text, then the button full width below.
- **View tabs**: wrap onto several lines; each is at least 44 pixels tall.
- **Topic cards**: one column. Each card's buttons wrap under the title.
- **Steps on first run**: stacked.

## Patterns and where they appear

- **Next step card**: a tinted card with a border in the primary colour, a small uppercase label, a heading, a line of text and one primary button. Used at the top of the views.
- **Progress line**: a row of counts, the numbers in bold, then a thin bar in the primary colour on a muted track. The bar is hidden from screen readers (`aria-hidden`) because the counts say the same thing.
- **View tabs**: buttons; the chosen one is the secondary style and has `aria-current="page"`. The others are ghost buttons.
- **Question and answer bubbles**: the examiner's question in a bordered card; the person's answer indented to the right and tinted in the accent colour.
- **Chips**: choice buttons for the confidence level (from the shared gym feel component).
- **Verdict card**: a bordered card; three labelled parts; the quote in a left border; an unverified notice in a muted box.
- **Room turns**: bordered cards for each character's line, with a listen button; the person's reply indented and tinted like an answer.
- **Claims**: muted boxes with the claim and the truth.
- **Topic card**: a bordered card with the title, five level bars, a status line, and buttons.
- **Folding panels**: used for "Manage fields", "Fixed (N)" and each passage in Sources. Their summary is at least 44 pixels tall.
- **Shared state blocks**: a busy banner (`LoadingState`) with a spinning icon and the label; an error block (`ErrorState`) with a "Try again" button.

## Colour roles

- **Primary action**: the Next step button's fill; "Draft my topics" in Territory and "Enter the room" are filled too. Tokens: primary.
- **Progress fill and level bars**: primary colour. Unfilled bars use the muted track.
- **Next step card**: primary at low strength for the background and border. Tokens: primary.
- **Answers and replies**: accent background and accent text.
- **Hints and footnote**: muted-foreground.
- **Warnings and errors**: the error block (from the shared states).
- **Surfaces**: cards use the card surface and border; the unverified notice and claims use the muted surface.

## Type and spacing

- Headings: small semibold titles for the views; the page heading comes from `PageHeader`.
- Question and verdict text: 14 pixels (`text-sm`); answer boxes: 16 pixels on phones and tablets (`text-base`).
- Spacing: blocks are separated by about 16 to 20 pixels (`space-y-4` and `space-y-5`).
- Long topic names, quotes and answers wrap (`break-words`); answers keep their line breaks (`whitespace-pre-wrap`).

## Interaction rules

- **Two-tap confirm**: every removal or undo (field, topic, source, mistake, exam, room, verdict, debrief) uses `ConfirmButton`. The first tap changes the label to the confirm text; the second does the action. The confirm lapses after a short wait.
- **One action at a time**: while an action runs, the page disables its buttons and shows the busy banner with the action's label.
- **Keep the typed text on failure**: the answer and reply boxes keep their text when an action fails (the text is cleared only after success). The error message says so: "Your text is kept. Try again."
- **Send shortcut**: Ctrl or Command with Enter sends an answer or reply.
- **Field switch**: changing the field remounts the views (`key={field.id}`), so a view does not show another field's draft.
- **Spoken lines**: optional; off by default. When on, the line is read as it appears, and reading stops when the person replies or leaves the room.
- **Keyboard and screen readers**: the tabs are a labelled group with `aria-current`; the progress counts are a labelled list; the question and verdict headings are labelled sections; the status lines use `role="status"`; the listen buttons name their line and turn.
- **Reduced motion**: the bar's width change is off when reduced motion is on (`motion-reduce`); the busy icon spins only with `motion-safe`.
- **Touch size**: buttons, selects, inputs and folding summaries are 44 pixels tall (`h-11`, `min-h-11`).

## Exceptions to `webui/AGENTS.md`

The design comment in `MasteryApp.tsx` names these differences from the default pattern, and gives the reason:

- **One Next step card above the views**: the page says what to do next, not only what exists. Reason in the code: the page tells you what to do.
- **A progress line always visible**: the counts show at a glance. Reason in the code.
- **First-run examples and three steps**: tappable field examples and the steps, so a first visit is not empty. Reason in the code.

Not an exception: the two-tap confirm, the 44-pixel touch targets and the accessible labels follow `AGENTS.md`.

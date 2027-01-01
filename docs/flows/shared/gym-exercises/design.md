# Design: shared gym exercise engine

This file describes how the four pages look and behave, on a wide screen and on a phone. It names colour roles, not colour codes. Where a page departs from the project UI rules in `webui/AGENTS.md`, the departure is marked as an exception.

## Layout

### Desktop (wide window, 1024 px and up)

- **Today**: a two-column row. The main column (about three parts) holds today's pick, the status line, the week strip and the links. The side column (about two parts) holds the goals form. Below it, a full-width "Daily brain session" row, then a grid of four area cards (two per row at small tablet widths, four per row at wide widths).
- **Exercise screen**: a two-column grid. The main column (about two parts) holds the task card, the inputs, the buttons, the status line and the feedback. The side column (about one part) is "Past attempts". Both columns sit inside a capped width.
- **My progress**: a capped width. Trend cards in two columns. The footer row has the "Do today’s exercise" button and the delete button side by side.
- **My work**: a capped width. The area filter buttons, the progress summary, then the list of saved items.

### Phone (below 640 px)

- Every grid becomes one column, in this order: the main content first, then the side content (past attempts or the goals form).
- Buttons in rows wrap onto more lines.
- The footer row on My progress stacks vertically.
- The "Past attempts" list follows the attempt and feedback, so the person reaches the feedback first.

### Tablets and landscape phones (768 to 1023 px)

- The gym layout (`webui/src/app/(authenticated)/gym/layout.tsx`) raises the size of text boxes to 16 px and the height of inputs, selects, and buttons to at least 44 px. This stops the phone browser zooming in when a text box is focused, and keeps touch targets large. The rule applies only in this range; from the desktop size up the normal mouse sizes apply.

## Patterns and where they appear

- **Card**: the task card ("Your task") on the exercise screen, the feedback card, each trend card on My progress, each area card on Today, the goals summary, and the progress summary on My work. A card has a border, a card background and padding.
- **List**: "Past attempts" on the exercise screen (each item opens to show the task, attempt and feedback); the saved attempts on My work; the "Latest sessions" list inside each trend card.
- **Expandable section** (native `<details>`): each past attempt, and "Latest sessions" in each trend card. Closed by default. Its summary line is the day and the start of the text, so the person can tell them apart.
- **Form**: the attempt text box, the optional "Your field" and "What feels stuck? (optional)" boxes, the photo input, and the goals form (three groups of choices, with a text box for a custom field).
- **Toggle chips**: the goal choices and the time choices on Today. Each is a labelled checkbox or radio button inside a clickable label.
- **Filter buttons**: "All" and the four area names on My work. The active one has the secondary style and `aria-pressed` set.
- **Dialog**: the "Delete all my work…" confirmation. It opens a modal with a title, a description, a typed confirmation field and two buttons.
- **Empty state**: on My progress, a title, a sentence with a real example and a button. On the exercise screen, a sample feedback card labelled as an example. On My work, a title and a link to Today.
- **Alert**: an error line with the `alert` role, placed under the action that failed.
- **Status line**: a line with the `status` role for progress and saved messages.

## Colour roles

These roles come from the theme. The code uses them by name, so dark mode follows the theme.

- **Primary action**: the solid button. On private exercises, "Save only" takes this role. On other exercises, "Get AI feedback" does.
- **Secondary action**: the outlined button, for example "Another task", "Try again", "Do today’s exercise", "Open session".
- **Quiet action**: the ghost button, for example "New AI task" and "Keep it".
- **Destructive**: the red button used for the armed second tap ("Tap again to clear", "Tap again to delete…") and for the final delete in the dialog. It appears only after the first tap.
- **Focus callout**: a lightly tinted panel with a primary border, used for "Focus from your last feedback".
- **Muted text**: the secondary text lines, blurbs, labels such as "(optional)", and the counts.
- **Error text**: the destructive text colour, for alerts.
- **Card surface**: the background for every card and list item.
- **Safety callout**: an accent panel with an accent text colour, used for the help note that appears when danger words are typed.
- **Progress bar**: the primary colour on a muted track, used for the share-right bars on My progress.

## Type and spacing rules the code relies on

- Page heading: the largest bold heading on the page, tight tracking. Section headings: a medium-size semibold heading. Field labels: small medium text. Explanatory text: small muted text. Help text under a field: extra-small muted text.
- Text boxes and the attempt box use 16 px text on tablets (see the layout rule above). On wide screens the normal size applies.
- Vertical rhythm: sections are separated by a consistent gap. Cards use a consistent inner padding.
- Links inside text keep a minimum touch height of 44 px on phones and 24 px from the small breakpoint up.
- Long trend titles on My progress wrap onto more lines (`break-words`).

## Interaction rules

- **Two-tap for destructive single actions**: "Clear attempt" and "Delete" on an attempt use two taps. The first tap changes the label to name the thing it will delete, for example "Tap again to delete {day}". The second tap does it. On the exercise screen, the armed state stays until the person taps again or switches task. On My progress, "Delete progress history" (`ConfirmButton`) is disarmed when the button loses focus.
- **Typed confirmation for bulk delete**: "Delete everything" in the dialog stays disabled until the person types DELETE.
- **Confirm that names the object**: the armed "Delete" on My work names the exercise title and the day.
- **Undo**: there is no undo for a delete. The armed second tap is the safeguard.
- **Keep the input**: when an AI call fails, the typed text stays in the box, and the message says so.
- **Progressive disclosure**: past attempts and "Latest sessions" are closed until opened. Feedback parts with no text are not drawn.
- **Keyboard**: every button and link can be reached by Tab, with a visible focus ring from the theme. "Try again" moves focus to the attempt box.
- **Screen readers**: the "Your task", "Past attempts", "Feedback", and "Focus from your last feedback" regions have labels. The busy and saved line has the `status` role; errors have the `alert` role. The back link, the photo input and the safety note are labelled in the source; the Today pick and area cards were not checked for icon-only controls.
- **Reduced motion**: the loading spinner stops turning when reduced motion is set. The progress bars animate width only when motion is allowed.

## Exceptions to `webui/AGENTS.md`

The project rules are written in `webui/AGENTS.md`. Three files are marked "Adopted design" by a comment at the top. An adopted design is not held to the rules where it differs on purpose. The differences and the reasons given in the comments are:

- **Today** (`webui/src/app/(authenticated)/gym/page.tsx`, comment at line 27, dated 2026-12-30). Differences: one solid primary action (today's pick); the daily session moved to a quiet row below; the goal form closed for new people; a visible week strip in place of a count sentence.
- **My progress** (`webui/src/app/(authenticated)/gym/progress/page.tsx`, comment at line 37, dated 2026-12-30). Differences: each trend shows its two periods as bars beside the words; the empty state gives a real example and a button; the page ends with a next step.
- **Exercise screen** (`webui/src/features/gym/components/ExerciseRunner.tsx`, comment at line 3, dated 2026-12-30). Differences: the two actions keep their places, and only the emphasis moves with privacy; "Saved." is visible; the last "try next" line is carried into the next attempt on the same task; typed text is kept when the task changes, with a note; an empty history shows an example of feedback.

Other points against the project rules, found by reading the code and not marked as adopted:

- The exercise screen has two action buttons side by side, "Save only" and "Get AI feedback". One is solid and one is outlined, and the solid one moves with privacy. The project rule asks for one primary action per view, so this is a departure. No reason is given in the code beyond the adopted-design comment.
- Stated for completeness: the "Delete" button on each past attempt and the "Delete progress history" button use the two-tap pattern, which matches the house style.

Checked by reading only: layout at phone and tablet widths, contrast of colour roles in light and dark modes, and the focus rings were not seen in a running browser.

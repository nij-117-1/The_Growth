# Bias Trainer: design

## Layout on desktop

- The page is a centred column, at most 6xl wide.
- Header: the title and a one-line description. Then the draft status line.
- Two columns from the large breakpoint:
  - Left (wide): the stage. Set-up form, answer form, or revealed view.
  - Right (20rem): the record panel, with the tally and past rounds.
- The answer stage keeps the situation and the answer box in one card column. The revealed view uses a two-column grid for the answer and the trap from the medium breakpoint.

## Layout on a phone

- One column. The record panel comes after the stage.
- The choice chips wrap onto new lines.
- The two start buttons stack, full width. The verdict buttons wrap.
- Touch targets: buttons are 44px tall on phones (`h-11`), and 48px for the main start and reveal buttons (`h-12`).

## Patterns

- **Card**: the situation card, the answer card, the revealed card, and the record.
- **Chip**: the choice buttons for bias, sureness, and guess. Each is a radio-style choice.
- **Form**: the set-up form and the gut answer form.
- **Disclosure**: "The situation" in the revealed view, and "Past rounds" in the record.
- **List**: the record rows (button plus delete button).
- **Dialog**: none.
- **Tab**: none.

## Colour roles

- **Primary action**: the "Give me a scenario" and "Lock in and reveal" buttons.
- **Trap highlight**: the "pull of the trap" box uses a light primary tint and border, to mark the key idea.
- **Record bar**: the primary fill shows the share of rounds seen through, per bias.
- **Destructive**: the delete confirm button, and the alert boxes.
- **Muted text**: captions, hints, the record's dates and fields.
- **Focus ring**: the ring token on every button, chip, and row.

No raw colour codes are used in this app's components.

## Type and spacing rules the code relies on

- Page title: bold, xl on phones and 2xl from the small breakpoint up.
- Section headings: semibold, base or small.
- Body: base for the situation text (on the stage), small for the record and the reveal sections.
- Spacing: 4 to 6 units between blocks; 4 to 6 units of padding in cards.

## Interaction rules

- **Stage focus**: the page moves focus to the stage after each stage change (set-up, answer, reveal, review), and scrolls it into view. Not on first load.
- **Commit before reveal**: the explanation is not shown until the person locks in, or chooses "Reveal without answering". This is the core rule of the app.
- **Two-tap delete**: deleting a past round needs a second tap on the same button. The first tap changes the label to "Delete?" and turns the button red. Leaving the button cancels the confirm. This is the house two-tap pattern.
- **Change field or bias** (with no confirm): it drops the open round without saving. The person is not asked to confirm, because a round that has no gut answer has not been saved yet. This is a point to check (see Exceptions).
- **Keyboard and screen reader**:
  - Chips are radio-style inputs with visible focus.
  - The gut answer error uses the alert role, and the answer box is marked as invalid.
  - The verdict line is a status line.
  - Icon-only delete buttons have a label.
- **Reduced motion**: the page has no motion of its own beyond the spinner in the busy line, which uses the motion-safe variant.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The page does not use the shared form-beside-result layout. The code marks this as a design choice: "One stage that moves through set up, answer, reveal, so the explanation cannot be read before the person commits to a gut answer. Bias chips replace the dropdown, and a record rail shows progress" (`BiasInoculatorPage.tsx`, header comment, design-lab, 2026-12-30).
- The bias choice is a row of chips, not a dropdown. Same reason as above.
- The record is a side rail that stays beside the stage on large screens.
- "Change field or bias" drops the open round without a confirm. The rule in `AGENTS.md` asks for a confirm or undo on destructive actions. The open round has no saved record, so the code does not treat it as destructive. Flagged for the reviewer.

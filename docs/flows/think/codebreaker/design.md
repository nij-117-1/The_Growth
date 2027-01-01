# Codebreaker: design

## Layout on desktop

- The page is a centred column, at most 6xl wide.
- Header: title and description on the left; the two sibling links on the right.
- Two columns from the large breakpoint: the main column on the left (flexible), the side column on the right (22rem).
- Main column: the case card, the answer form, and the result card, stacked.
- Side column: the cipher bench, the starter card, and the codebook, stacked.

## Layout on a phone

- One column. The case comes first, then the answer form, the result, the bench, and the codebook.
- The method choices wrap into rows. The worksheet letter boxes wrap too.
- The check, hint, and solution buttons sit in a row that wraps.
- Touch targets: buttons are 44px tall (`h-11`), and each letter box in the worksheet is at least 44px wide (`min-w-11`).

## Patterns

- **Card**: the worked example, the case card, the answer form, the result card, the bench, and the codebook.
- **Choice pill**: the method choices, as radio inputs shown as pills. A chosen pill is filled in the primary colour.
- **Worksheet grid**: a row of small labelled boxes, one per symbol. Not a table.
- **Disclosure**: the cipher bench's tools.
- **Progress bar**: one thin bar per method in the codebook.
- **Level tag**: a small rounded tag "you are here" beside the person's level.
- **Form**: the starter form and the answer form.
- **Dialog**: none.
- **Tab**: none.

## Colour roles

- **Primary action**: "New AI case", "Check", and the chosen method pill.
- **Result emphasis**: the solved result card uses a primary border.
- **Progress**: the primary fill on the codebook bars and the level tag.
- **Warning and confirm**: the "Discard this case?" button uses the outline style, and the confirm line is plain text.
- **Muted text**: notes, captions, and the codebook footer.
- **Focus ring**: the ring token on every pill, button, and field.

No raw colour codes are used in this app's components.

## Type and spacing rules the code relies on

- Page title: bold, 2xl.
- Case sender: semibold.
- Encrypted text: monospace, large, in a muted box, so the symbols line up.
- Text fields: 16px, so phones do not zoom on focus.
- Spacing: 3 to 4 units between blocks.

## Interaction rules

- **Two-press replace**: replacing an open case with work in it asks for a second press on the same button. The button label changes to "Discard this case?".
- **Worksheet typing**: a typed letter moves focus to the next blank box.
- **Keyboard and screen reader**:
  - The method choices are a named group of radio inputs.
  - Worksheet boxes have a label for each symbol, with the word "dot" or "dash" spoken for Morse symbols.
  - The result heading has a status role and takes focus when a new result arrives.
  - The status line and errors use the status and alert roles.
- **Reduced motion**: the spinner is disabled when reduced motion is set.
- **Answer locked**: once the case is closed, the answer fields and the method choice are disabled.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The case is a worksheet with a letter box under every symbol, not a text box. The code marks this as an adopted design: "the intercept is a worksheet with a letter box under every symbol, methods are one-tap chips, the next case starts from the result, and the record is a codebook of every code by level" (`Codebreaker.tsx`, header comment, design-lab, 2026-12-30).
- The methods are one-tap chips instead of a select. Same reason as above.
- The record is a codebook grouped by level, not a list of cases. Same reason as above.
- The "Discard this case?" replacement uses a second press on the same button, not a confirm dialog. This is the house two-tap pattern for an action that cannot be undone.

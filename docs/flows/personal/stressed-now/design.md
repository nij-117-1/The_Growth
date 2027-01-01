# Stressed now: design

## Layout

### Desktop

- Content capped at a wide maximum (`max-w-5xl`).
- Two columns from the large breakpoint: the breathing guide on the left (sticky, stays in view), the worries and the pick on the right.
- The three-step progress line spans the full width above the columns.

### Phone

- One column, in this order: progress line, breathing guide, worries, pick, practice line.
- Sort buttons stack to one per row; on small-width-and-up screens they sit side by side.

## Patterns

- **Progress line**: three equal boxes with numbers and names. A done step gets a stronger border and a soft fill, and a "Done: " word for screen readers.
- **Breathing guide**: a card with steps, a circle, a phase word and a timer button.
- **Worry row**: a bordered box with the worry text and two toggle buttons.
- **Pick row**: a group of toggle buttons, with one chosen.
- **Example buttons**: full-width on phones, inline on wider screens.
- **Safety panel**: an alert-styled box, shown only when needed.

## Colour roles

- **Primary action**: the chosen sort or pick (filled with the primary colour).
- **Done step**: a primary-tinted border and soft fill.
- **Muted text**: guidance, counts and the practice line.
- **Surface**: cards and toggles use the card surface and border tokens.
- The code uses theme tokens (card, border, ring, primary, muted-foreground). No raw colour codes are used on this page.

## Type and spacing

- Heading: large and bold. Section headings: semibold.
- Toggle and input text: at least the base size, so the inputs do not zoom on phones.

## Interaction rules

- **Destructive actions**: none. Sorts and picks can be changed by tapping again or by "Choose a different one".
- **Progressive disclosure**: the pick section appears only when there is something to pick; the safety panel only when needed.
- **Keyboard**: the input, buttons and toggles are in the normal order. The worry toggles are announced with their pressed state.
- **Screen readers**: the progress line is an ordered list with a label. The pick result is a status region.
- **Reduced motion**: the breathing circle does not move when reduced motion is on; only the words and the timer change.
- **Exceptions to `webui/AGENTS.md`**: the file is marked "Adopted design (design-lab, 2026-12-30)". The code gives these reasons: on desktop the breathing guide sits beside the worries so it stays in view while sorting; sorting uses two large toggle buttons per worry instead of radio chips; a three-step progress line shows where the person is; the empty state offers real examples to tap; picking a worry shows its first step with a way to choose again. Nothing typed is saved, as before.

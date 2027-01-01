# Money calculators: design

## Layout

**Desktop (1366 × 768 and wider).** The shell is capped at `max-w-4xl`. Each sum is a two-column workspace: inputs on the left (`minmax(0,1fr)`) and the result panel on the right (about 18 rem, sticky under the top of the page). The three-way switch sits above it.

**Phone.** One column: the switch first, then the inputs, then the result. The result comes straight after the inputs, so there is no long scroll between a number and its answer.

## Patterns

- **Switch**: a three-button group of equal width (`grid-cols-3`), with the chosen one pressed.
- **Input section**: a bordered card with a heading and a grid of fields (three across on wide screens).
- **Result panel**: a bordered card with a live status region (`role="status"`).
- **Debt block**: a small bordered fieldset per debt, with four fields in a two-by-two grid on phones.
- **Example starter**: a dashed box with one button.
- **Link row**: "Add this to My budget" as a full-width outline link.

## Colour roles

- **Primary action**: none; these are inputs and a switch. The switch's chosen state uses a primary border.
- **Result figure**: bold, large, with tabular figures.
- **Warning**: the negative-number note uses the destructive text role.
- **Muted text**: the notes and footnotes (`text-muted-foreground`).
- **Surfaces**: cards use `bg-card`; the starter uses a dashed border.

## Type and spacing

- Result figure: 3xl bold with tabular figures.
- Inputs: 44 px tall on phones (`h-11`).
- Spacing: `space-y-4` between the switch and the sum; `space-y-3` inside the input card.

## Interaction rules

- **No destructive actions** exist, because nothing is saved.
- **Progressive disclosure**: one sum at a time, so a phone does not scroll past three forms to reach a result.
- **Clamping**: numbers are clamped to set maximums (for example 1,000,000,000 for amounts, 1,000 percent for interest, 80 years for savings, 600 months for loans). A negative number shows a note and counts as 0.
- **Keyboard and screen readers**: every field has a label; the invalid state sets `aria-invalid` and `aria-describedby`; the results are in `role="status"` regions; hidden sums are not read out.
- **Touch targets**: the switch buttons and inputs are 44 px tall.
- **Reduced motion**: no animation is used.

## Exceptions to webui/AGENTS.md

- `Calculators.tsx` has an "Adopted design" comment (design-lab, 2026-12-30). It differs on purpose: one sum at a time, chosen by a switch at the top; the result sits beside the inputs on desktop and straight after them on a phone; the debt sum starts from a labelled example and compares the two orders in plain words, with a next step to My budget; typed numbers are kept when switching sums.
- Not checked: layout at phone and desktop widths, contrast, and dark mode (reading only).

# Decision journal: design

## Layout

**Desktop (1366 × 768 and wider).** The page is capped at `max-w-5xl`. Two equal columns from `lg`: the write form on the left and the person's decisions on the right. The groups in the right column stack in this order: "Ready to check", the calibration summary, "Waiting for their date", "Checked".

**Phone.** One column. When something is ready to check, that group is shown first, above the form, so the next action is at the top. Otherwise the form comes first.

## Patterns

- **Form**: one bordered card. The four required parts come first; the two optional ones sit behind a disclosure.
- **Decision card**: a bordered card with a small status line ("Ready to check since…" or "Check on…"), the choice in medium weight, and labelled lines.
- **Result block**: a muted tint for the recorded result.
- **Disclosure**: native `<details>` for the optional fields and for the check form.
- **Group**: a titled list of cards (three groups).
- **Sureness picker**: a row of six radio labels (three across on phones, six across on wide screens).
- **Empty state**: a dashed card with an icon, text, the example and one button.
- **Calibration**: a bordered card with three short sentences.

## Colour roles

- **Primary action**: "Save decision" and "Save what happened".
- **Selected option**: primary border and accent tint on the chosen radio label.
- **Errors**: destructive text.
- **Muted text**: status lines, "Other options" and "Could go wrong" lines, the scope note, and the calibration footnote.
- **Surfaces**: cards use `bg-card`; the result block uses a muted tint.

## Type and spacing

- Page title: the shared header style.
- Card text: small (`text-sm`); the choice is medium weight.
- Spacing: `space-y-5` between groups; `space-y-4` inside the form; `space-y-3` in cards.
- Text areas use base text size on phones (`text-base`) to avoid zoom on focus.

## Interaction rules

- **Destructive actions**: delete uses a two-tap button; the armed label says "Tap again to delete this decision". A failure is announced.
- **Progressive disclosure**: the two optional fields are folded; the check form is open only on a card that is ready; calibration is hidden until three checks exist.
- **Focus**: "Use this example" moves focus to the choice field.
- **Keyboard and screen readers**: each field has a label; the sureness picker is a fieldset with a legend; the saved and check notices are status lines; errors use `role="alert"`.
- **Touch targets**: buttons and radio labels are 44 px tall on phones.
- **Reduced motion**: the disclosure arrow turns with `motion-reduce:transition-none`.
- **Tone**: the calibration footnote says to use it "to notice patterns, not to judge yourself".

## Exceptions to webui/AGENTS.md

- `Journal.tsx` has an "Adopted design" comment (design-lab, 2026-12-30). It differs on purpose: the write form shows the four required parts first and folds the two optional ones; decisions are grouped as Ready to check, Waiting and Checked, so the next action is at the top; on phones, decisions ready to check come above the form; the empty state fills the form with a real example (it does not save); the "Check what happened" form opens on the card that is due; a calibration summary appears after three checks.
- The delete uses the two-tap pattern, which the house rules allow.
- Not checked: layout at phone and desktop widths, contrast and dark mode (reading only).

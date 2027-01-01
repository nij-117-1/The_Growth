# Steganography Lab: design

## Layout

**Desktop (1366 by 768 and wider).** The header (title, "Back to Codebreaker" and the intro) sits at the top, then the three-tab bar. On the Find tab, the message and its lenses and calls take the wider left column, and the record takes a narrower right column. The content is capped at about five columns wide. The Hide tabs use one wide column: the inputs on the left, the result on the right.

**Phone.** One column. The tab bar is three equal cells. The Find set comes first, with the lenses as full-width toggles, then the calls, then the record. Hide tabs stack the secret, the cover and the result.

## Patterns and where they appear

- **Tab bar**: three tabs at the top, with arrow-key movement between them.
- **Progress strip**: eight cells above the Find message, one per message; filled for called, marked for the current one.
- **Lens toggles**: two toggle buttons over the message, showing hidden marks.
- **Call buttons**: "Clean" and "Hidden", side by side.
- **Answer line**: "Correct" or the lens hint, in a status line.
- **Record and tally**: saved sets and the count by method.
- **Two-panel result**: "What people see" next to "What an inspector sees".
- **Download and check**: the picture's download and read-back actions.

## Colour roles

- Primary action: "Clean" and "Hidden" (the verdict buttons), "Next message", "Hide in this picture".
- Success: "Correct" and "Score saved.".
- Error text: the save failure and the picture errors.
- Muted text: hints, the intro, the cover text.
- Surface: panels use the card surface; the tab bar uses the muted surface.

Raw colour values are not used in this app's own code.

## Type and spacing

- Page title large and bold; panel headings semibold.
- Tab labels and the verdict buttons are at least 44 pixels tall on phones (the tab buttons use a minimum height of 44 pixels).
- Lens toggles are at least 44 pixels tall on phones and take the full row.
- The message is shown in a monospace-friendly box so spacing is visible.

## Interaction rules

- The verdict buttons go away once used, so focus moves to "Next message" after a call, and the person keeps their place.
- The three tabs stay mounted, so a half-done set and typed input survive a tab change.
- Keyboard: arrow keys move between tabs; each tab panel is labelled by its tab.
- The answer for a message is shown at once, so the person learns from each call.
- Save status is shown as text, not colour alone.
- Reduced motion: the app's own code adds no motion.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The page carries an "Adopted design" note (design-lab, 2026-12-30), in `StegoLab.tsx`. Its stated differences:
  - An inspector's bench, with lens toggles over the message.
  - An instant answer after each call.
  - A saved record beside the bench.
  - Results that update as the person types, instead of a button.
- "New set" discards the current set without a confirm. This does not follow the house rule for destructive actions. It is listed as an open question in [README](README.md).

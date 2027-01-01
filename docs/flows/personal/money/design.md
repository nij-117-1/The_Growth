# Money (first step): design

## Layout

### Desktop

- One column, capped at a medium-wide maximum (`max-w-4xl`) in the shell.
- Heading and intro at the top; the tab row under it; the walk card; the goal card; the shared note at the bottom.
- The answer buttons sit in a row, each with a minimum width.

### Phone

- One column. The answer buttons share the row and stretch to fill the width.
- The tab row wraps onto as many lines as needed, each tab at least 44px tall.

## Patterns

- **Tab row**: four links in one group, with the current page marked.
- **Walk card**: one question at a time, a progress line and bar, and three answer buttons.
- **Result card**: a small label, the ladder title, the reason, a line showing the question that decided it, and three buttons (place, change, start again).
- **Goal card**: a short explanation and one button, or a status line after success.
- **Shared note**: small muted text at the end of every money page.

## Colour roles

- **Primary action**: "Yes" (the first answer button) and the place link on the result.
- **Secondary action**: "No", "Not sure", "Change last answer" and "Add a money path" (outlined).
- **Muted text**: intros, the "Not sure" note and the shared note.
- **Progress fill**: the primary colour.
- **Danger text**: the add-path error.
- Theme tokens only in these components (card, border, primary, muted-foreground, destructive).

## Type and spacing

- The question is a base-size, medium-weight line, so it reads as a sentence.
- The result title is large and semibold.

## Interaction rules

- **Destructive actions**: none. Answers are changed by going back, not deleted.
- **Progressive disclosure**: one question at a time. The result appears only when the walk stops or finishes.
- **Keyboard and screen readers**: focus moves to each new question or result after a button press, and is not moved on first paint. The progress bar has a label and a value text. The add-path error is an alert.
- **Reduced motion**: the progress bar's width change is turned off when reduced motion is on.
- **Exceptions to `webui/AGENTS.md`**: the file is marked "Adopted design (design-lab, 2026-12-30)". The code gives these reasons: one question at a time with Yes, No and Not sure buttons instead of eight ticked boxes; the walk stops at the first no, so most people answer two or three questions; the result card names the first step, says why, and links to the money page where to act on it; "Change last answer" and "Start again" sit beside it; nothing is sent to a model.

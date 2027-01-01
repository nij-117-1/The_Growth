# Wait ten minutes: design

## Layout

**Desktop (wide window):**

- A single column capped at a medium-wide width, with the back link above the header.
- Below the header, two panels side by side (from the large breakpoint up): the words on the left, the clock and choices on the right. Both panels are cards of equal width.
- The practice line sits under both panels.

**Phone (narrow window):**

- The two panels stack: the words first, then the clock and choices.
- Buttons and chips are at least 44 pixels tall (the "h-11" and "min-h-11" classes).
- Full-width buttons on phones; auto width from the small breakpoint up.

## Patterns

- **Card:** the two panels. Surface colour is the card token with a thin border and rounded corners.
- **Form:** the words box and the strength chips.
- **Progress bar:** a thin bar under the clock (progress role, with value text).
- **Radio chips:** native radio inputs hidden visually and styled as chips. Arrow keys move between them.
- **Numbered list:** the three steps in "How it works".
- **Help list:** a closed details element under the back link (progressive disclosure).

## Colour roles

- **Primary action:** the "Park it for 10 minutes" button and a selected chip (primary background with primary text).
- **Progress fill:** the primary colour.
- **Quote of the parked words:** a left border in the primary colour on a muted background.
- **Muted text:** for helper notes, the clock label, and the "Nothing was written" line.
- **Safety note:** an accent background with an accent text colour and a ring-coloured border. It uses role "alert".
- **Status line:** plain text, with an accent background only for the "Change it" notice.

No raw colour codes are used in this app. All colours come from theme tokens.

## Type and spacing

- Page title: the large bold heading size.
- Panel headings: base semibold.
- Body and helper text: small size.
- The clock number: extra-large, semibold, tabular digits, so the numbers do not shift as they count down.
- Spacing is the project's usual gap and padding scale (4 to 6 units).

## Interaction rules

- **Destructive actions:** none on this screen. Clearing the wait ("Start a new wait" or "Change it") does not delete a stored moment, and the words are not kept after the choice. The screen does not ask to confirm.
- **Progressive disclosure:** the help list is closed until needed. The two-minute steps appear only while waiting.
- **Keyboard and screen readers:** each chip is a real radio control. Each panel has an accessible label. The progress bar has a label and a value text. The message line has a status role, and the safety note has an alert role.
- **Reduced motion:** the progress bar width transition is switched off when reduced motion is set.
- **Focus:** chips and links show a visible focus ring.

## Exceptions to webui/AGENTS.md

This screen is marked "Adopted design" in its source. The differences from the project rules, as written in that comment, are:

- Two columns on desktop, with the words on the left and the clock on the right.
- The parked words stay on screen while waiting.
- The wait survives a reload in this tab.
- An optional 1 to 5 strength before and after.
- A "Start a new wait" step after a choice.

The project rules still apply to accessibility, to keeping input, and to not misleading the person. The screen keeps the words on screen while waiting, which is a design choice and not a loss of input.

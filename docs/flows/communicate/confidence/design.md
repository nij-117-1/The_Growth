# Confidence Builder: design

## Layout

- Desktop: the home page is a single column capped at a medium-wide width (the page uses `max-w-3xl`). The task set cards sit in a two-column grid from the medium breakpoint up. The header has the title on the left and the "New" button on the right.
- Phone: the title and the "New" button share a row. The header text is hidden while a round is open, so the round card has room.
- The create page is capped at `max-w-2xl`. On phones and small tablets, the submit button sticks to the bottom of the screen with a safe-area padding.
- Not run in a browser at any width (see open questions in README.md).

## Patterns

- Tabs: "Task sets" and "History" (the tab list stays full width on phones).
- Next-step card: a highlighted card with the area label, the task title, the reason, and one "Start this task" button.
- Set cards: links that look like cards, with the area name, a summary line, and an optional "Coming up" line.
- Round card: the rating steps for before and after, with the steps and success sign of the task (`ActiveRound.tsx`).
- Status banners: a success-coloured banner for a saved round and for the comfort step-up offer, and an alert line for errors.
- Dashed empty-state box: the help with numbered steps and an example.
- Two-tap button: "Get different tasks" asks for a second tap before replacing tasks.
- Form choices: a dropdown with a hint under it, and a custom-text option for the area.

## Colour roles

- Primary action: "Start this task" and "Create tasks".
- Success: the saved banner, the coach note, and the completed-all icon.
- Warning or attention: the round-in-progress notice (muted background with a border).
- Error: alert text in the destructive colour.
- Muted text: hints, the set summary lines, and the note under the create form.
- Focus ring: the ring colour from the theme on links and controls.

## Type and spacing

- Heading: 20 pixels on phones, 24 pixels from the small breakpoint up.
- Buttons: 44 pixels tall on phones and 36 pixels on larger screens.
- Cards: 12 pixel corner radius (`rounded-xl`) for panels, with padding of 16 to 24 pixels.

## Interaction rules

- One primary action per view: the next-step card's "Start this task" when a task is ready; otherwise "New" in the header.
- Destructive actions: "Get different tasks" is two-tap; delete asks for confirmation (the confirm text was not read).
- Progressive disclosure: the area details are collapsed behind "Add details (optional)" and open on first paint when the draft already has details.
- Reveal on phones: after a round is saved, the saved banner scrolls into view so it is not hidden under the round card.
- Keyboard: the set cards are links with a visible focus ring; the dropdowns are keyboard reachable.
- Reduced motion: no motion is added by these pages.
- AI output: each set says its tasks are AI-generated suggestions, and the person is told to skip any that do not feel right. The create form says what is sent to the model.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The home page is marked as an adopted design (design-lab, dated 2026-12-30). The reasons given in the code: the home page is a loop, not a list of sets; the next task sits at the top with one Start button; the round (rate, do, rate, save) happens in place; task sets are the library below; history shows each finished task as a before and after rating track.

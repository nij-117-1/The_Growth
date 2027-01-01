# Say It Straight: design

## Layout

- Desktop (a 1366 by 768 window and wider): the setup form and the progress list sit in one column, and the result panel sits beside it. The page uses the shared explainer shell (`ExplainerPageShell`) for this split.
- Phone: one column. The setup form comes first, then the progress list, then the result panel.
- The layout was read from the source. It was not run in a browser at any width (see the open questions in README.md).

## Patterns

- Form: the setup form, with labelled fields and a collapsed "More options" panel (native `<details>`).
- Card-like panel: the round and the coach report.
- Progress list: a list of finished attempts with score and filler-word counts.
- Confirm dialog: the browser confirm for discarding work and clearing progress.
- Status line: the shell's busy line, which names the step in progress.

## Colour roles

- Primary action: the "Start practising" button and the submit control.
- Muted text: hints, the AI-data note, and the "Listener, channel, length" summary hint.
- Border: the "More options" panel border.
- Focus ring: the ring colour from the theme, on the summary and controls.
- Colours are theme tokens in the code, not raw colour values.

## Type and spacing

- Form spacing: a vertical gap of one unit between fields (`space-y-4`), and two columns for difficulty and ideal length from the small breakpoint up.
- "More options" summary: at least 44 pixels tall, for touch.
- Form fields are disabled while a scenario is being set up.

## Interaction rules

- Destructive actions (new scenario, discard, clear progress) ask for confirmation. The confirm text names what will be lost (attempts or typed text).
- Progressive disclosure: the secondary options are collapsed behind "More options" and open automatically when one of them has an error.
- Keyboard and screen reader: the "More options" summary is a native disclosure control with a focus ring. Errors for fields are shown next to them by the shared field components.
- Reduced motion: the chevron in the "More options" summary stops animating when reduced motion is set.
- AI output: the page tells the person that what they type is sent to the AI model. The coach report is AI-generated text.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The file marks an adopted design (design-lab, dated 2026-12-30). The reason given in the code: filler words are marked as the person types and in the feedback, found on the device with no model call. The writing box and the feedback sit side by side on wide screens.

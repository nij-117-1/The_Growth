# Colour trainer: design

## Layout on desktop

- **Wide containers (56 rem or more)**: two columns. The drill takes the left column, and the progress panel sits in a fixed 20 rem column on the right. The whole block is capped at 77.5 rem.
- **Narrower containers**: one column, capped at 56 rem. The progress panel moves below the drill.
- **Match mode, top to bottom**: heading sentences, the two swatches side by side, three sliders, the buttons, and the result lines. The swatches are 7 rem high on phones and 10 rem high from the small breakpoint up.
- **Opposite mode, top to bottom**: the question and hint, the start swatch, the four option buttons in one row from the small breakpoint up, the single action button, and the answer sentence.
- **Fit at 1366 by 768**: not measured. The two-column switch depends on the container width, not the window height.

## Layout on a phone

- **Column**: one column, full width.
- **Swatches**: side by side, each taking equal width.
- **Opposite options**: a grid of two columns, so the four options sit in two rows.
- **Buttons**: wrap onto more lines when needed.
- **Progress panel**: below the drill.

## Patterns

- **Mode switch**: the shared segmented control (`Choices`), drawn as two chips, with the selected chip in the primary colour.
- **Swatch**: a coloured square with a caption, in a figure element. Its colour comes from the round's numbers.
- **Sliders**: three native range inputs, each with a label and its value on the right.
- **Option card**: an option button with a coloured square, a text label, and (after an answer) its hue. The border is highlighted for the right answer.
- **Result line**: a status region under the drill, with plain sentences.
- **Feedback list**: a bulleted list, one line per slider.
- **Progress panel**: a bordered panel with a title, two mode lines, and an empty state with an example.
- **Empty state**: the shared dashed panel with an icon, title, and example.
- **Error state**: the shared alert panel with a message.

## Colour roles

- **Primary action**: "Check my match", "Next colour" (match), and the selected mode chip.
- **Secondary action**: the outlined "Reset sliders" and "Skip".
- **Correct answer**: a primary-coloured border with bold text, and a check mark. The check mark is text, so colour is not the only signal.
- **Wrong pick**: a cross mark in text, with the right answer still marked.
- **Warning or error**: the alert panel in the destructive colour.
- **Muted text**: captions, hints, and the secondary lines in the progress panel.
- **Exercise swatches**: the swatch colours are the exercise itself, drawn with inline colour values. They are not theme tokens (see "Exceptions").

## Type and spacing rules

- **Header**: the shared page header, with the title and one line of description.
- **Heading sentence**: medium weight.
- **Score line**: semibold, for the score and the closeness word.
- **Numbers**: tabular figures on the slider values and the score.
- **Slider height**: 44 pixels (`h-11`) on the range input, which meets the project touch minimum.
- **Spacing**: the drill's sections use gaps of 2, 3, and 4 units. The two-column layout uses a gap of 6 units between the columns.

## Interaction rules

- **Destructive actions**: none. "Next colour" and "Reset sliders" discard only the current guess, and nothing is deleted from storage. They are not confirmed.
- **Locking**: after "Check my match", the sliders are disabled so the checked guess cannot change. After an option is picked, the options are disabled.
- **Keyboard**: the sliders are native range inputs, so arrow keys move them. Options and buttons are native buttons. The tool adds no shortcuts.
- **Screen readers**: each slider's value text includes its unit. Each option button's name includes "Option N", and after an answer also its hue. The result lines are status regions.
- **Reduced motion**: the drill has no animation of its own, so no reduced-motion rule is needed here. The shared buttons carry their own transitions.
- **Focus**: every control shows a visible focus ring from the shared styles.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Adopted design**: the file header says "Adopted design (design-lab, 2026-12-30)". It differs on purpose, and the code gives these reasons:
  - The drill sits beside a progress panel on desktop, not in one narrow column.
  - After a check, each slider says which way it is off and by how much, with both numbers.
  - The opposite answer shows the hue numbers.
  - Progress shows today and the last 7 days for each drill, with an example when empty.
  - Saving is unchanged: one result per check.
- **Inline colour values**: the swatches use inline colour values. The file header gives the reason: "Swatch colours are the exercise data, so they are inline." This is the only hard-coded colour in this tool.

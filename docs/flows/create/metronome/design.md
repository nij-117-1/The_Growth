# Metronome: design

## Layout on desktop

- **Column**: one standard column, capped at 48 rem, centred.
- **Main card**: two columns inside the card from the small breakpoint up (640 pixels). Left: the beat row, the bar and status text, and the Start button. Right: the speed controls, the slider, and the two settings.
- **Below the card**: the note line "Start slowly. Raise the speed only when you can play it cleanly." and the error line when one applies.
- **Fit at 1366 by 768**: not measured. The card and note fit in the column; the two inner columns sit side by side.

## Layout on a phone

- **Column**: one column inside the card. The beat row and Start come first, then the speed controls, the slider, and the two settings.
- **Start**: full width, 48 pixels high, so it is easy to reach.
- **Speed buttons**: four small buttons and the number on one row, spread across the width.
- **Beat circles**: wrap onto a second line if the bar has six beats and the screen is narrow.

## Patterns

- **Beat row**: a row of numbered circles, one per beat. The sounding beat is filled in the primary colour. Silent beats are dashed. Every other beat is outlined. It is decorative for assistive technology.
- **Primary action**: one Start or Stop button.
- **Step buttons**: outlined square buttons for −5, −1, +1, +5, each with a minimum size of 44 pixels.
- **Speed readout**: a large bold number between the step buttons, with tabular figures.
- **Slider**: a full-width range input, in the primary colour.
- **Segmented choice**: the shared `Choices` control for the two settings.
- **Status line**: a status region under the bar text.
- **Note**: a small muted line.

## Colour roles

- **Primary action**: Start, and the selected setting chip.
- **Sounding beat**: primary fill with primary-foreground text.
- **Silent beat**: dashed muted border with muted text, so silence is shown by shape, not only by colour.
- **Other beats**: a plain border with muted text.
- **Secondary action**: the outlined step buttons.
- **Error**: destructive text for the sound message.
- **Muted text**: the bar text, the tempo line, the notes.

All colours are theme tokens.

## Type and spacing rules

- **Speed number**: the largest text on the card.
- **Tempo line**: small muted text, centred under the number.
- **Beat numbers**: bold small text with tabular figures.
- **Buttons**: the Start button is 48 pixels high (`h-12`), and the step buttons are 44 pixels high (`h-11`) with at least 44 pixels of width.
- **Spacing**: gaps of 4 and 6 units inside the card; 4 units between the card and the note.
- **Motion**: the beat circle's colour change uses a transition, and it is switched off when reduced motion is set.

## Interaction rules

- **Destructive actions**: none. Nothing is saved or deleted, so no confirmation is needed.
- **Changing settings while running**: the speed and patterns take effect on the next beat, so the click does not stop or jump.
- **Keyboard**: every control is a native button, range input, or radio, so Tab reaches each and Enter or Space presses it. The tool adds no shortcuts.
- **Screen readers**: the beat row is hidden from assistive technology. The status line announces the state ("Keep with the click." or "Silent bar: keep the beat yourself."). The step buttons have names that say the direction and amount ("Slower by 5"). The slider is labelled "Speed".
- **Reduced motion**: the beat circle's colour change has no transition when reduced motion is set.
- **Focus**: every control shows a visible focus ring from the shared styles.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Adopted design**: the file header says "Adopted design (design-lab, 2026-12-30)". It differs on purpose, and the code gives these reasons:
  - A numbered beat row shows the current beat, the bar, and the silent bars. The sound alone hid them.
  - Start sits beside the beat row at the top, not at the bottom.
  - The speed shows its tempo name, and has −5, −1, +1, +5 buttons for phones, not only the slider.
- **Beat row hidden from assistive technology**: the beat row is marked `aria-hidden`. The code gives no separate reason; the status line carries the silent-bar state for screen readers.

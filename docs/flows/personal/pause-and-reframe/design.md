# Pause and Reframe: design

## Layout

### Desktop

- One centred column, capped at a narrow maximum width (`max-w-xl`), with the record below the breathing section.
- The breathing section is a bordered card with centred content.

### Phone

- The same single column. Strength choices sit in a three-column grid on small screens and move to one centred row on wider screens.
- The help panel and the practice line sit under the record, so the main action is first.

## Patterns

- **Breathing card**: one card that holds all states: setup, running, finished, saving and saved.
- **Chip group**: single-choice buttons used for minutes, strength and change.
- **Progress bar**: shown while breathing, with a text label and a numeric value for screen readers.
- **Status line**: one line under the circle that names the phase or the result.
- **Record card**: a card with a count line and a short list.
- **Help panel**: a closed disclosure.

## Colour roles

- **Primary action**: "Start breathing" (the default button), the chosen chip, the progress fill.
- **Secondary action**: "Stop" and the outline buttons.
- **Muted text**: the guidance lines and record dates.
- **Danger text**: the save error.
- The circle uses the border and accent tokens, so it reads in light and dark mode.

## Type and spacing

- Heading: large and bold, centred. Phase word: large and semibold.
- Buttons use a fixed height of 44px on all sizes.

## Interaction rules

- **Destructive actions**: none on this page.
- **Progressive disclosure**: the length and strength choices appear only before the start; the after-questions appear only when the pause ends; the next-step choices appear only after a save.
- **Keyboard**: every chip and button is reachable. Focus rings are visible.
- **Screen readers**: the phase word is a status region; the progress bar has a value and a text version; errors use an alert region.
- **Reduced motion**: the circle's scale changes only when motion is allowed (`motion-safe:`). Without it, the words and the timer carry the phase.
- **Keeping input**: on save failure the answers stay, as the code's comment says.
- **Exceptions to `webui/AGENTS.md`**: the file is marked "Adopted design (design-lab, 2026-12-30)". The code gives these reasons: the pause asks how strong the feeling is before and after (optional, saved with the record); it shows the phase, seconds left and a progress bar in words and not only in the circle; it offers the next step on the spot instead of one dead-end link; it keeps the person's answers when a save fails; the help panel and the record sit below the main action, not above the title.

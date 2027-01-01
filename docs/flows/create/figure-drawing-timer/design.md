# Figure drawing timer: design

## Layout on desktop

- **Column**: one column, capped at 48 rem (the frame's `max-w-3xl`), centred in the page.
- **Setup view, top to bottom**: back link, heading and blurb, the two choice rows side by side when they fit, the plan sentence, the picture control, the Start button, then the sessions card.
- **Session view**: the status line and the large timer on one row; the progress strip and time bar below; the stage (picture or stick figure) in a bordered card, with the figure at up to 28 rem high; the controls row below the stage.
- **Stage size**: the stage height is half the viewport height, capped at 28 rem. Whether the controls stay visible on a 1366 by 768 window was not measured.

## Layout on a phone

- **Column**: full width of the screen, with the frame's padding.
- **Choices**: the option chips wrap onto more lines when they do not fit.
- **Session**: the same order. The controls row wraps, so the four buttons can sit on two lines.
- **Hint line**: hidden below the small breakpoint (the class `hidden sm:block`), so phones do not see it.

## Patterns

- **Card**: a bordered panel with a rounded corner and the card background. Used for the stage, the sessions card, and the finished card.
- **Segmented choice**: the `Choices` component. Each option is a radio button drawn as a chip. The selected chip uses the primary colour. Arrow keys move between options.
- **Progress strip**: one bar segment per pose, in an ordered list. The current segment is tinted, drawn segments are full, and future segments are muted.
- **Time bar**: a thin bar under the progress strip. It shrinks as the time runs out.
- **Timer text**: the time left, in large bold digits.
- **Form control**: a file input, with a help line under its label.
- **Empty state**: a dashed bordered panel with an icon, a title, and one example sentence.
- **Result card**: a status region with one line of result and two buttons.
- **Alert**: a line of destructive-coloured text with the alert role, used for the save failure.

## Colour roles

- **Primary action**: the Start button, Draw again, Resume, and the selected choice chip.
- **Secondary action**: the outlined "Next pose" and "Change settings", and the ghost "Stop and save" and "Chime".
- **Progress (drawn)**: the primary colour, full strength.
- **Progress (on screen)**: the primary colour at about 40 percent strength.
- **Progress (to come)**: the muted background colour.
- **Warning or error**: the destructive text colour for the save alert.
- **Muted text**: the secondary text for the blurb, the hint, and the help lines.
- **Figure line**: the foreground text colour, so the stick figure follows light and dark mode.

All colours are theme tokens. There are no raw colour codes in this component.

## Type and spacing rules

- **Heading**: large bold text, tight tracking.
- **Blurb and help**: small text in the muted colour.
- **Timer**: the largest text on the session view, with tabular figures so the digits do not shift.
- **Spacing**: the blocks use small vertical gaps set in the component (`space-y-2`, `space-y-3`, `space-y-5`), inside the frame's `space-y-4`.
- **Touch targets**: the buttons and choice chips use a minimum height of 44 pixels (`h-11`) on the file input and the chips. The Create layout raises the sizes of shared controls between 768 and 1024 pixels (see "Exceptions").

## Interaction rules

- **Destructive actions**: none in this tool. "Remove pictures" clears only the pictures in memory. It is not confirmed, because nothing is saved or deleted from storage.
- **Stop and save**: ends the session and saves the work. It is not confirmed, because it keeps the work rather than removing it.
- **Progressive disclosure**: the plan sentence sits above Start, so the person knows the length before starting. The sessions summary sits below, so it does not compete with Start.
- **Keyboard**: every control is a native button, file input, or radio, so Tab reaches each one and Enter or Space presses it. The tool adds no keyboard shortcuts.
- **Screen readers**: the timer has the timer role and the label "Time left". The pose count is a status region. The progress strip names each pose and its state. The stick figure has a label. The reference picture has the alt text "Your reference picture". The Chime button says whether it is on or off.
- **Reduced motion**: the time bar's animation is switched off when the person prefers reduced motion (the class `motion-reduce:transition-none`).
- **Focus**: every control shows a visible focus ring from the shared button styles.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Adopted design**: the file header says "Adopted design (design-lab, 2026-12-30)". It differs on purpose, and the code gives these reasons:
  - The plan is stated in words above Start, and the week's sessions sit under it.
  - The drawing stage has a progress strip and a time bar.
  - Stop saves the poses already drawn.
  - The finished card offers Draw again in one tap.
- **Hint hidden on phones**: the hint line is hidden below the small breakpoint. The code gives no reason.

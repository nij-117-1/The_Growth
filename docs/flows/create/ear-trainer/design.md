# Ear trainer: design

## Layout on desktop

- **Frame**: the wide frame, capped at 72 rem (`max-w-6xl`), centred.
- **Top row**: the back link and heading, then the mode switch on its own row.
- **Main area from the large breakpoint up**: two columns. The question card takes the left column (flexible width). The "This round" side panel takes a fixed 18 rem column on the right, and both start at the top.
- **Question card, top to bottom**: the sound count and question; the start, play, or next button; the answer buttons in a row of three (for three or fewer answers) or two columns; the key hint; the result line; the gap ruler.
- **Side panel, top to bottom**: round progress bar with counts, trend lines, today's count, weak sounds, the empty example, and the "Meet the sounds first" disclosure.
- **Fit at 1366 by 768**: not measured. The side panel is placed beside the question from the large breakpoint (1024 pixels) up, so a 1366 wide window uses two columns.

## Layout on a phone

- **Column**: one column. The question card comes first, then the side panel.
- **Answer buttons**: modes with three or fewer answers (Higher or lower, 5th or octave, Easy intervals) use three columns. Modes with four or more answers (Six intervals, All intervals, Chords) use two columns on phones and three from the small breakpoint. Each button is 48 pixels high.
- **Mode switch**: the chips wrap onto more lines.
- **Key hint**: hidden below the large breakpoint, where the number keys are shown in the hint line.
- **Gap ruler**: a 13-cell row that stays full width.

## Patterns

- **Segmented control**: the shared `Choices` control for the six modes.
- **Question card**: a bordered card with the question, the main action, and the answer buttons.
- **Answer button grid**: one button per answer. The button text is the answer label. The right answer after a reveal has a thicker primary border and bold text. Each button shows its number key from the large breakpoint up.
- **Gap ruler**: a row of 13 small bars, one per semitone in an octave, filled up to the gap. Below it, the gap in words, so the ruler is not the only signal.
- **Progress bar**: a thin bar for the round, with a progress role and a value text.
- **Side panel**: a bordered aside with short lines and one disclosure.
- **Disclosure**: a native details element for "Meet the sounds first", with one button per answer.
- **Round result card**: a card with the count in large numbers, the miss list as small chips, and two actions.
- **Empty state**: the shared dashed panel with an icon, title, and example.
- **Alert**: destructive text with the alert role.

## Colour roles

- **Primary action**: "Start a round of 10", "Next sound", "See the round result", and the selected mode chip.
- **Secondary action**: "Play again" (outlined), "Start another round" (primary, in the result card), and the "Back to the music plan" link (outlined card style).
- **Right answer**: a primary-coloured border with bold text and a check mark.
- **Wrong pick**: a cross mark in text. The border is not changed, so the mark is the signal.
- **Progress and gap**: primary-coloured filled bars over a muted track.
- **Warning or error**: destructive text for the alerts.
- **Muted text**: the question explanations, the key hint, the trend lines, and the miss sentence.

All colours are theme tokens.

## Type and spacing rules

- **Heading**: the shared heading.
- **Sound count**: small muted text above the question.
- **Question**: medium weight.
- **Round result number**: very large bold text with tabular figures (for example "7 of 10 right").
- **Buttons**: 48 pixels high (`h-12`) on the main actions and answers, and 44 pixels high (`h-11`) in the side panel. Both meet the project touch minimum.
- **Spacing**: gaps of 2, 3, and 4 units in the card and between the columns.

## Interaction rules

- **Destructive actions**: none. Changing the mode ends the round and clears the answers on screen, but every answer already given has been saved. This is not confirmed, because nothing is deleted from storage.
- **One tap to answer**: an answer is final at once. The code does not allow changing it, which keeps each answer counted once.
- **Keyboard**: digits 1 to 9 answer (only for the number of answers in the mode, while a question is open). Space plays the question, or goes on after an answer. Key presses are ignored while a typing field has focus. Native buttons also work with Tab and Enter.
- **Screen readers**: the round's progress bar has a value text. The result line and the trend lines are status regions. The answer group has the name "Your answer". The side panel is a labelled aside.
- **Sound-only question**: the question is heard, not read. After an answer, the note names and the gap in words appear. There is no visual version of the question before an answer (see Open questions in `README.md`).
- **Reduced motion**: the progress bar width change uses a motion-safe transition, so it does not animate when reduced motion is set.
- **Focus**: every control shows a visible focus ring from the shared styles.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **Adopted design**: the file header says "Adopted design (design-lab, 2026-12-30)". It differs on purpose, and the code gives these reasons:
  - A round of ten sounds with a summary and next steps.
  - On desktop the question sits beside this round's progress and the 7-day trend.
  - A semitone ruler after each answer.
  - Keys 1 to 9 answer, and Space plays or goes on.
  - An empty state with a real example.
- **Question is sound-only before an answer**: AGENTS.md does not mention this case. It is recorded here because the question has no visual form before an answer, which limits it for people who cannot hear the sound. The code gives no reason.

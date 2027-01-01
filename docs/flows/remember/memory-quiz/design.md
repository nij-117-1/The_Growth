# Memory Quiz: design

## Layout on desktop

- A centred column with the topic chooser above the question card.
- The question card holds the question, then the typed-answer box, then the reveal, then the two answer buttons side by side.
- The keyboard hint sits under the card.
- The session counts and round bar appear beneath the card once there are answers.

## Layout on a phone

- The instruction line is hidden; the heading and Question Bank link stay.
- The topic chooser wraps into chips.
- The answer buttons become a two-column row pinned to the bottom of the screen (sticky, with the safe-area padding). They are at least 48 px tall.
- The reveal stacks the typed answer above the saved answer.

## Patterns

- **Card**: the question card.
- **Chips**: topic chooser links, each with its due count.
- **Form field**: the typed-answer box (optional, not saved).
- **Empty state**: one icon, a title, a short text, and links.
- **Progress bar**: this run's answers (decorative).

## Colour roles

- **Primary action**: Show answer (before reveal), and I knew it (the default answer button).
- **Secondary action**: I missed it (outline until chosen), Skip for now (ghost).
- **Suggestion**: the suggestion line uses muted text; the chosen button changes style.
- **Muted text**: the keyboard hint, the hint under the typed-answer box, the early note.

Raw colours are not recorded here.

## Type and spacing

- The question is the largest text on the card (large and semibold on wider screens).
- The answer sits in a bordered box with its label in small muted text.

## Interaction rules

- **Destructive actions**: none. Nothing the quiz does deletes anything.
- **Undo**: none. An answer is recorded when you press a button. Skip does not record an answer.
- **Progressive disclosure**: the answer is hidden until Show answer is pressed. The typed answer is shown only if you wrote one.
- **Keyboard**: Space or S shows the answer; K marks knew; M marks missed; Enter in the typed-answer box shows the answer (Shift+Enter adds a line). Focus moves to the question heading when a new question appears, and to the answer label when the answer is shown.
- **Screen readers**: the question is announced as "Question: <text>"; status and error lines use role status or alert; the session counts are text.
- **Reduced motion**: the round bar component has no animation classes. The rest of the page was not checked for motion.

## Exceptions to webui/AGENTS.md

- The typed-answer box is optional and is not saved. The hint says so. This is deliberate.
- The suggestion "you knew it" or "you missed it" is given only as a suggestion, and the page says "You decide." This is deliberate.
- Open question: `webui/AGENTS.md` was not compared line by line.

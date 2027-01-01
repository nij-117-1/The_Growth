# Maths track: design

## Layout on desktop

- The page is a centred column, at most 5xl wide.
- The start page has two columns from the large breakpoint:
  - Left: the ten topic cards in two columns.
  - Right (19rem): the next-step card, kept in view while the person scrolls, and the links under it.
- The question card is a single centred column, at most 2xl wide. The answer box and the Check button sit on one row.
- The summary is a single centred column, at most 2xl wide.

## Layout on a phone

- One column. The next-step card comes above the topics, so the next action is at the top.
- The topic cards stack in one column.
- The answer box and the Check button stack, full width.
- Touch targets: buttons and links are 44px tall (`h-11`). The answer box and the check button are 48px tall (`h-12`).

## Patterns

- **Card**: the next-step card, the topic cards, the question card, and the summary.
- **Topic card**: a row with the topic title, blurb, and level line.
- **Level bar**: three steps of rising height, with the filled steps showing the level. Used on the topic cards and in the summary.
- **Progress strip**: one bar per question in the round. Filled with the primary colour for right, the destructive colour for wrong, a dark tint for the current question, and a muted tint for the rest.
- **Disclosure**: each missed question in the summary is a native disclosure.
- **Chart**: the reading-data questions show a small list chart (`DataChart`).
- **Form**: one answer box with one button.
- **Dialog**: none.
- **Tab**: none.

## Colour roles

- **Primary action**: the "Find my starting point", "Start", and "Practise" buttons.
- **Next topic**: the next-step topic card has a primary border and ring.
- **Right**: the primary tint on the verdict box and the filled bar segments.
- **Wrong**: the destructive tint on the verdict box and the bar segments.
- **Muted text**: blurbs, notes, and the "not counted" line.
- **Focus ring**: the ring token on every card link, button, and field.

No raw colour codes are used in this app's components. One exception: the summary's level bars use the primary colour and a muted colour token.

## Type and spacing rules the code relies on

- Page title: bold, 2xl.
- Question prompt: semibold, large on phones and xl from the small breakpoint up.
- Answer box text: large (lg), with a 16px minimum on phones (to stop iOS zooming on focus).
- Spacing: 3 to 4 units between blocks.

## Interaction rules

- **No timer**: the page says "there is no timer". Nothing counts down.
- **Pause, not discard**: a round can be paused. The person is told that starting another round replaces a paused one.
- **Stop without saving** is a ghost button under the question card. It is not a two-tap action; its label states what happens. This is a point to check (see Exceptions).
- **Progressive disclosure**: the missed questions in the summary are closed disclosures.
- **Keyboard**: the answer box is focused when a question opens. Enter in the answer box submits the check.
- **Screen reader**: the question's answer box is labelled with the unit. The verdict is a status line. The summary heading takes focus when the summary opens.
- **Reduced motion**: the page has no motion of its own.
- **Scroll**: each new question, and each start or summary, scrolls the page top into view.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The start page is a level map, with three steps per topic, not equal cards. The code marks this as an adopted design: "a level map (three rungs per topic) instead of equal cards, the next action in a side panel on desktop and on top on a phone, a centred one-question view, and an end-of-round summary screen" (`MathsTrack.tsx`, header comment, design-lab, 2026-12-30).
- The next action is a side panel on desktop and sits on top on phones (same reason as above).
- "Stop without saving" is a ghost button with no confirm. The round's answers are lost. The label states this, but the code does not ask again. Flagged for the reviewer against the destructive-action rule in `AGENTS.md`.

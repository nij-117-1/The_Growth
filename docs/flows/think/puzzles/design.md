# Puzzles: design

## Layout on desktop

- The page is a centred column, at most 5xl wide.
- Header row: the title on the left, then the session bar, the "New puzzle" button (open view only), and the draft status.
- Level board: the theme box on top; the four levels in a row of four on wide screens (two per row below that); "Surprise me with any level" and the "More options" disclosure side by side below.
- Open puzzle: two columns from the large breakpoint. The puzzle and its answer on the left; the help panel, the hint area, and the scratchpad on the right (20rem wide).
- History below both views.

## Layout on a phone

- One column throughout. The four levels sit in two columns.
- On the open puzzle, the help panel comes after the answer, not beside it.
- The header title is hidden in the open view on small screens, and only the icon button remains for "New puzzle".
- The wait bar is sticky at the bottom with a 3 unit margin. Its button is at least 44px tall.

## Patterns

- **Card**: the level tiles, the puzzle card, the history disclosure.
- **Level tile**: a large button with the level name, a small bar chart of four steps (the level highlighted), the blurb, and the record line.
- **Form**: the theme box and the "More options" disclosure.
- **Disclosure**: the options and "All your guesses" and the warm-up answer. Closed until opened.
- **Status bar**: the sticky wait bar. It uses a live status line.
- **Alert**: the request error under the level board or in the answer area.

## Colour roles

- **Primary action**: the suggested level tile (primary border and tinted background), the "Suggested" tag, the "Check answer" button.
- **Success**: the verdict line when correct, and the solution box.
- **Wrong or destructive**: the verdict line when not quite, and the alert boxes.
- **Muted text**: blurbs, hints, the distance line, and the notes line.
- **Accent badge**: the "AI-generated" badge.
- **Trail marks**: one small square per round, coloured by outcome. Marks are named in a tooltip and an ordered list label.

No raw colour codes are used in this app's components. The PuzzleResult uses a success text token.

## Type and spacing rules the code relies on

- Page title: bold, xl on phones and 2xl from the small breakpoint up.
- Level names: bold, large, with the first letter capitalised by the style.
- Body: small for hints and notes, base for the puzzle text on small screens and large on large screens.
- Puzzle text: rendered as Markdown with a measured width (about 75 characters).
- Spacing: 4 to 5 units between blocks.

## Interaction rules

- **Two-tap give-up**: "Give up and show the answer" changes to "Tap again to show the answer" on the first tap. The second tap shows the solution. This is the house two-tap pattern for a step that cannot be undone in practice.
- **Confirm for the draft reset**: the draft status control asks before clearing the open round (`confirmReset`).
- **Progressive disclosure**: the options, the guesses, the warm-up answer, and the history are all closed until opened.
- **Keyboard**: Ctrl+Enter (Cmd+Enter on Mac) checks the answer. The level buttons, hint and check buttons are ordinary buttons with a visible focus ring.
- **Screen reader**:
  - Verdicts and hints are announced through hidden status lines.
  - The wait bar is a status line.
  - Errors use the alert role.
  - The open puzzle's heading is hidden text ("Your puzzle").
- **Reduced motion**: the spinner uses the motion-safe variant, so it stops when reduced motion is set.
- **Scroll**: a new puzzle or a change of view scrolls the page top into view. On phones, each new verdict, hint, or solution is brought into view.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The page has no separate form and result screens. The code marks this as a design choice: "no session list landing and no form/result split. A 'puzzle desk': a staircase of levels starts a puzzle in one tap; the open puzzle sits beside its hints and scratchpad; sessions are a switcher in the header" (`PuzzlePage.tsx`, header comment, design-lab, 2026-12-30).
- The levels are a staircase of tiles, and one tap starts a puzzle. This replaces a single primary button. The code marks this as an adopted design.
- The level tiles are large buttons with no confirm. Starting a new puzzle archives the open one, so nothing is lost. The reason is in the code: "Keeps a finished or abandoned round in the history, so replacing it never loses it."
- The "More options" disclosure holds the two selects, so the level tiles are the main action.
- The wait bar is sticky, so "Stop waiting" is always in view. The code says the server may still finish, and that nothing new is applied.

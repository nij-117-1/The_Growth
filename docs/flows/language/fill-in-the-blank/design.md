# Fill in the Blank: design

This file describes how the screen is laid out and behaves, and where it departs from the project UI rules in `webui/AGENTS.md`. For the steps and the exact on-screen text, see [flow.md](flow.md).

## Adopted design

`FibPage.tsx` carries an "Adopted design" comment (design-lab, 2026-12-30). Under `webui/AGENTS.md` an adopted design is not failed for its differences from the UI rules. Accessibility, keeping input and data, and not misleading the person still apply, and they are checked below. The comment names these differences:

- The gap is shown inside the sentence, and the answer is typed there.
- A correct sentence shrinks to one line.
- A finished set shows a summary with the missed sentences and the next step.
- Hints come in steps: the hint, then the first letter, then the answer.
- The settings form is still the shared `TesterLayout`, so on phones it sits above the sentences.

## Layout

### Desktop (1366 by 768 and 1920 wide)

- The header shows the title and the description, with the draft controls (save status, reset, clear) beside them.
- Two columns from the large breakpoint up. The settings form is on the left and sticks to the screen while scrolling. The result panel is on the right.
- The settings form ends with a sticky bar holding the Start practice button.
- Sentences are listed one after another in the result column. Each correct sentence is a single line.
- The progress bar sits below the sentences. It is not fixed.
- The example buttons are not under the form on a desktop. They are in the empty state in the result column, which is shown when no set exists.

### Medium (tablets, below the large breakpoint)

- The form and the result are two pages, one at a time, as in the shared shell.
- Sentences are listed in full. The one-at-a-time navigation is hidden from the medium breakpoint up.

### Phone (below the medium breakpoint)

- Page 1, the form: the pair notice, Level, Situation, Questions, More options, the Start practice button at the bottom, then the privacy note and the example buttons.
- Page 2, the result: the result header, then the sentences. Only one sentence is shown at a time. A numbered row of buttons (one for each sentence, with its state) sits at the top.
- A bar fixed to the bottom of the screen holds the progress text, the Previous and Next buttons, and the Start over button. It stays above the safe area at the bottom of the screen.
- After finishing, "Review all" shows every sentence.

## Patterns

- **Card**: each sentence is a card. The summary is a card. The empty state is a dashed card.
- **List**: the sentence navigation (a numbered row), the missed-sentence list in the summary, and the result actions.
- **Form**: the settings form, built from the shared fields (Level, Situation, Questions, More options). It has a sticky submit bar on large screens.
- **Inline field**: the answer box sits inside the sentence text. A sentence without a gap falls back to a field below the sentence.
- **Dialog and tab**: none on this page.
- **Disclosure**: "More options" is collapsed by default, using the shared `OptionalFields` component. It opens by itself when a field inside it has an error, so a validation message is never hidden.

## Colour roles

Colours are named by role. The code uses theme tokens only, and the files checked have no hard-coded colours.

- **Primary action**: Start practice; Check when the box has text; Retry missed.
- **Secondary or outline action**: Check when the box is empty; Start over; Copy; Download; the example buttons.
- **Ghost action**: Regenerate in the result header (a ghost button, not the primary one).
- **Quiet action**: Show hint, First letter, Show answer (ghost buttons).
- **Success**: the "Correct" label, the tick icon, and the border and light fill of a correct grade.
- **Error**: the alert for failed requests and the "Not quite. Try again." grade (red-toned border and fill, error icon).
- **Neutral grade**: "Almost. Fix it and check again." uses the border and muted fill, not the error colour.
- **Muted text**: the sentence number, the context clue, the hint, the first-letter line, and the "AI-generated" label.
- **Answer reveal**: the muted fill with a border for the shown answer.
- **Current sentence**: the primary border and ring on the selected number in the phone navigation.
- **Answered or correct or not correct** in the navigation: a light primary fill, a success fill with a border, and an error fill with a border.

Light and dark mode use the same tokens. The success token is defined for both themes in `webui/src/app/globals.css`. Contrast was not measured.

## Type and spacing

- Sentence text: base size with loose line height. Correct sentences drop to small text on phones and base on larger screens.
- Sentence numbers and letter counts use tabular numbers, so they line up.
- Hint and context lines: small, muted.
- The first-letter hint uses a monospace font with wider letter spacing.
- Touch targets: 44 px (the `h-11` and `size-11` classes) on phones for every button and the answer box. From the medium breakpoint up they shrink to 32 px or 36 px.
- Cards use a fixed vertical padding on phones and a larger one on larger screens.
- The phone bar is fixed at the bottom with blurred background, and a safe-area padding is used.

## Interaction rules

- **Confirm or undo**:
  - Clear saved draft and Reset to defaults use the two-tap pattern from `DraftStatus`. The second tap is needed within four seconds.
  - Start over has no confirmation and no undo. Show answer has no undo for that sentence.
  - Regenerate has no confirmation. It replaces the set and its answers.
  - See the exceptions section below.
- **Progressive disclosure**: hints and the first letter appear only when asked. Correct sentences collapse to one line. On phones one sentence is shown at a time. "More options" is collapsed.
- **Keyboard**:
  - Enter checks the answer. Enter while the text is being composed (for example an input method) is ignored.
  - Each number in the phone navigation is a button with a label that includes its state and `aria-current` for the sentence on screen.
  - Every control has a visible focus ring (`focus-visible:ring-2` with the ring token).
  - Icon-only buttons (Previous, Next) have an accessible name.
- **Screen readers**:
  - Errors use `role="alert"`. The grade block and the progress line use `role="status"`.
  - The progress line is a status region, so changes are announced.
  - The sentence cards are plain blocks, not a list or a form. Each card starts with its number, and its input has the accessible name "Missing word in sentence {n}".
- **Reduced motion**:
  - The spinner uses the motion-safe variant.
  - The form alert's slide-in is turned off with the reduced-motion variant.
  - Scrolling to a sentence on phones uses the browser's default scroll; no smooth animation is added by this page.
- **Focus on loading**: when a set starts, focus moves to the progress box, as the shared shell does.

## Exceptions to `webui/AGENTS.md`

Each row names the rule, what this page does, and the reason if the code gives one.

- **Destructive actions need a confirm or an undo**: Start over clears every answer with no confirmation and no undo. The code gives no reason. This is a gap, not an adopted-design choice. Show answer also has no undo for that sentence. The adopted-design comment does not mention either action.
- **Success shows next actions (copy, download, regenerate, save)**: this page offers copy, download, and regenerate. It has no separate save action, because the draft saves on every change. The code does not say this is a deliberate exception.
- **One primary action per view**: the form page has one primary action (Start practice). The result page has several buttons in the bottom bar (Previous, Next, Start over, Review all), which is more than one. The code does not say whether this is deliberate.
- **Desktop first**: the sentence answer sits inside the text, which is the adopted-design change. Otherwise the layout follows desktop first.
- **Design experiments and the adopted design**: the differences in the "Adopted design" section above are accepted under the AGENTS.md rule for adopted designs.
- **Check light and dark mode**: the tokens support both themes, but the pages were not run in either theme. See Open questions in [README.md](README.md).

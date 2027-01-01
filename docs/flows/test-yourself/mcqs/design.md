# MCQ Generator: design

This file describes how the MCQ Generator looks and behaves: the layout on desktop and on phones, the patterns it uses, the colour roles, the type and spacing rules, and the interaction rules. The project rules are in `webui/AGENTS.md` (section "UI and UX rules").

## Layout on desktop

- **Two columns** (from the large breakpoint, `lg`): the form on the left, in a column about 380 pixels wide, sticky so it stays in view. The result on the right, taking the rest of the width. The grid is set in `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`.
- **Form footer**: the submit row is sticky at the bottom of the form column, with a top border and a blurred background.
- **Before a result**: the right column shows the empty state with the topic examples.
- **Sessions**: the app opens on the session list (`picker` mode of `ToolSessions`), not on the form. The list is one centred column, about 4xl wide.
- **Quiz step bar** (one by one view): placed under the question, not pinned to the bottom of the window. This is so options C and D stay visible on a 768-pixel-tall window. The source comment in `components/quiz/McqQuiz.tsx` gives this reason.

## Layout on a phone

- **Two pages, one at a time** (below `lg`): the form page with its own "Generate MCQs" button at the end, and the result page with the output alone.
- **Navigation between pages**: "New query" returns to the form and keeps the inputs. "View last result" opens the last result when one exists. Both labels come from `ExplainerPageShell.tsx`.
- **Submit button**: sticks to the bottom of the screen while the form is open (`max-md` rules in `FormActions.tsx`).
- **Result header**: the count and "Generate more" are stacked into a two-column grid. The copy controls sit at the top right.
- **Step bar**: pinned to the bottom of the screen on phones so the thumbs reach it. The previous and next buttons show only arrows (their words are hidden with `sr-only`).
- **Touch size**: the section layout sets a 44-pixel minimum on tablets and landscape phones for text fields, selects and buttons (`layout.tsx`, `TOUCH_SIZES`). Field text is 16 pixels so the phone does not zoom on focus.

## Patterns and where they appear

- **Plain form column**: the fields sit directly on the page, with a small gap between them, and no card around them. Used in the form column.
- **Folded panel** ("More options"): a native disclosure (`Disclosure` in `features/practice/components/Disclosure.tsx`) that opens by itself when one of its fields has an error. Its summary shows the current values. Used on the form only.
- **Folded box** ("Past Questions"): a disclosure for the past questions box, closed by default.
- **Example buttons**: outline buttons in a bordered card (empty state, "Try a topic"). One tap fills the field; the person still presses the submit button.
- **Result card**: the question card (`Card`) with a number badge, the question text, four option buttons, an explanation box, and a confidence row.
- **Score pill**: a rounded, primary-tinted label at the top of the quiz, with live announcements.
- **Summary card** (all answered): a card with a bordered, destructive-tinted box for "sure and wrong" questions.
- **Busy banner**: a status box above the form that names the step and keeps the inputs.
- **Two-tap confirm**: used for "Reset to defaults", "Clear this MCQ set", "New set" and the "Tap again to…" labels.

## Colour roles

These are roles, not raw colour codes. The code uses theme tokens.

- **Primary action**: the submit button, the "Next question" button, and the score pill. Tokens: primary.
- **Success** (correct answer): the option border and background, the "Correct" line, and the check icon. Tokens: success.
- **Error** (wrong pick, "sure and wrong", alerts): the option border, the "Wrong" line, and the red alert box. Tokens: destructive.
- **Warning** (AI disagrees with the key): an amber notice box. Exception: the code says "No warning token in the theme, so amber stays here." (`McqQuestionCard.tsx`).
- **Muted text**: hints, the draft status, the AI label, and the data note. Tokens: muted-foreground.
- **Surface**: cards use the card surface; the "More options" panel uses a muted, translucent surface.

## Type and spacing

- Text fields and selects use 16 pixels on phones and tablets to prevent zoom on focus. On desktop, the shared controls use smaller text.
- Option buttons use 16 pixels on phones and 14 pixels from `sm` up.
- Headings: the result heading is large and semibold; card titles are semibold.
- Spacing between blocks is a small, regular gap (about 16 pixels in the form, 12 to 16 pixels in the card).
- The keys hint under the score is small and muted, and shows only on desktop.

## Interaction rules

- **Destructive actions** ("New set", "Reset to defaults", "Clear this MCQ set") use a two-tap confirm. The first tap changes the label, and the second tap acts. The confirm window for "New set" is 4 seconds (`CONFIRM_WINDOW_MS` in `McqQuiz.tsx`). After it, the label goes back.
- **Undo** is offered where data is kept: "Try again" for one answer, "Reset answers" and "Start over" for the set.
- **Progressive disclosure**: the secondary settings are folded; the explanation and the confidence row appear only after an answer.
- **Keyboard**:
  - A, B, C, D answer the current question when no field has focus (one by one view).
  - Left and right arrows move between questions.
  - Ctrl or Cmd with Enter runs the form in a multi-line field (`FormActions.tsx`).
  - Options stay focusable after an answer, but clicks and keys are ignored.
- **Screen readers**: the score line and the result line are live regions (`aria-live`, `role="status"`). Errors use `role="alert"`. Icon-only buttons have `aria-label`. The question buttons say their number and state.
- **Reduced motion**: spinners and the error slide-in use motion-safe or reduced-motion classes (`motion-safe:animate-spin`, `motion-reduce:animate-none`).
- **Focus**: after "Stop waiting", focus moves to the notice, because the stop button is removed when the run ends (`ExplainerPageShell.tsx`).

## Exceptions to `webui/AGENTS.md`

The form and the quiz carry an "Adopted design (design-lab, 2026-12-30)" comment. Under `AGENTS.md`, an adopted design may differ from the layout and style rules, and keeps its reason. The differences given in the code are:

- **Question by question** in the default view, with A to D keys and arrows, instead of a full list. Reason in the code: one question at a time with answer and move keys.
- **Confidence check** after each answer ("How sure were you?"), so that wrong answers given with "Sure" are called out at the end. Reason in the code: the reader can see overconfident misses.
- **Step bar under the question on desktop**, not pinned to the window bottom. Reason in the code: on a 768-pixel-tall window the pinned bar hid options C and D.
- **Amber warning colour** for the AI disagreement notice, because the theme has no warning token. Reason in the code.

Not an exception: the two-tap confirm for destructive actions, the AI label and data note, and the 44-pixel touch targets on phones all follow `AGENTS.md`.

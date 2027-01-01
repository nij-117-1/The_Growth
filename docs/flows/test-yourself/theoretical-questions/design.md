# Theoretical Questions: design

This file describes how Theoretical Questions looks and behaves. The project rules are in `webui/AGENTS.md` (section "UI and UX rules").

## Layout on desktop

- **Two columns** from the large breakpoint (`lg`): the form on the left (about 380 pixels, sticky), the question set on the right. Grid in `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`.
- **Question set**: a column of progress box, step bar and one card at a time (one by one view), or every card (list view).
- **Question card**: a card about the width of the result column, with the number badge at the start of the question.
- **Session list**: one centred column before the form.

## Layout on a phone

- **Two pages** (below `lg`): the form page with "Generate Questions" at the end, and the question page. "New query" returns to the form; "View last result" opens the last set.
- **Submit button**: sticky at the bottom of the screen while the form is open.
- **Grade and model-answer buttons**: full width on phones (`max-sm:w-full`), 44 pixels tall.
- **Header**: the count and the "Generate more" button sit in a grid; the view toggle moves to the row under the count.
- **Step bar**: pinned at the bottom of the screen on phones, and a compact row below the large breakpoint.
- **Touch size**: 44 pixels on tablets and landscape phones, from the section layout.

## Patterns and where they appear

- **Example topic row**: small outline buttons with a "Try:" label, under the topic field.
- **Sample question card** (empty state): a dashed-border card with a sample question in a quoted block and a focus line. It says it is a sample, not generated.
- **Progress box**: a bordered card with a sentence, a "Go to question N" button, and a thin progress bar. The bar fills in proportion to graded questions.
- **Question card**: number badge, question text, focus chip, folded "Hint" box, answer box, folded image panel, action row, feedback.
- **Feedback card**: the grader's feedback view (see `../performance-grader/design.md`).
- **Model answer card**: the expert answer view (see `../expert-answer/design.md`).
- **Two-tap confirm**: for "Reset to defaults" and "Clear this question set".

## Colour roles

- **Primary action**: "Generate Questions", the question number badge (primary tint). Tokens: primary.
- **Success**: the progress bar fill, and the graded step chip. Tokens: success.
- **Muted text**: hints, the focus chip, the sample focus line, the AI label, the data note. Tokens: muted-foreground.
- **Error**: alerts for validation and errors. Tokens: destructive.
- **Surface**: the progress box and the sample card use card and muted surfaces; the sample quote uses a muted, translucent surface.

## Type and spacing

- Field text is 16 pixels on phones and tablets.
- The count heading is large and semibold.
- The question text is rendered as Markdown in a small prose size.
- The focus label is a small, rounded chip with a border.
- The answer box has a minimum height of about 80 pixels and does not resize by hand.

## Interaction rules

- **Progress**: the progress sentence and the "Go to question N" button are in a polite live region, so the next question is announced.
- **Clearing a grade**: editing the answer removes the grade but not the model answer, so the person sees the feedback matches the text.
- **Progressive disclosure**: the hint, the image field and the past questions are folded; the grade and model answer appear only when they exist.
- **Keyboard**: the step navigator and buttons are ordinary buttons. The answer box is a labelled text area.
- **Screen readers**: the grade score is announced in a hidden live line ("Graded X.X out of 10."). The model answer is announced as "Expert answer ready.". Errors use `role="alert"`.
- **Focus on stop**: after "Stop waiting", focus goes back to the button that started the run.
- **Reduced motion**: the progress bar's width change and spinners respect `motion-reduce`.
- **Images**: an attached image is kept only until the page changes ("Not saved between visits").

## Exceptions to `webui/AGENTS.md`

The form carries an "Adopted design (design-lab, 2026-12-30)" comment. Its stated differences:

- **One-tap example topics**. Reason in the code: a quick start.
- **A sample question in the empty result**, not text only. Reason in the code: so the empty result says what comes back; the sample is marked as not generated.
- **A progress strip with "Go to question N" and a "Next question" button after each grade**. Reason in the code: to move through the set.
- **A plain slider value** for the count. Reason in the code: the count is shown in words.

Not an exception: the AI label, the data note, the two-tap confirm and the 44-pixel touch targets follow `AGENTS.md`.

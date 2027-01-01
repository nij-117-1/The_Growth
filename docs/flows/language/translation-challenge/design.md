# Translation Challenge: design

This file describes how the screen is laid out and how it behaves. The project UI rules are in `webui/AGENTS.md`. Differences from those rules are listed under [Exceptions](#exceptions-to-webuiagentsmd). Screen steps are in [flow.md](flow.md).

## Layout on desktop

Sizes are from the class names in the code. The screen was not opened in a browser.

- **Title bar:** the title and description on the left. On the right, the draft controls as icons (from `lg`).
- **Two columns from `lg` (1024px):** the settings form on the left, in a column up to 380px wide, and the challenge on the right, in a column that takes the rest of the width. The form column is sticky, so the submit button stays at the bottom of the form while the challenge scrolls.
- **Right column, stacked cards:** the step strip, the source card, then the answer card. Cards use the same gap between them.
- **Before the first challenge:** the form is shown in a centred column up to 672px wide. Whether the empty-state card is visible at this point is not confirmed (see Open questions).

## Layout on a phone

- **One column.** The settings form comes first, then the "Or start with an example:" buttons. Below `lg` the result is shown in place of the form, and a control returns to the form ("Change settings").
- **Sticky bottom bar:** the primary action ("Check my answer", "Check again", "Next challenge", or "New challenge" in the form) and the reveal button sit at the bottom of the screen. They keep a safe-area gap for devices with a home bar.
- **Touch size:** buttons and list rows are 44px tall below `sm`. The draft menu button is 44px square.
- **Text size:** the text in the answer box and the source line is 16px or more. The step strip and hints are 12px.
- **Scroll offset:** the feedback and the model answer scroll to just above the sticky bar.

## Patterns and where they appear

- **Card:** the empty-state intro (dashed border), the step strip card, the source card, and the answer card. The answer card has its overflow visible on phones so the sticky bar can stick.
- **Form:** the settings form with selects, a collapsible group "More options" (About you and Focus), and a privacy note under the submit button.
- **Step list:** a three-item ordered list with the current step marked (`aria-current="step"`). It appears on every result.
- **Numbered list:** the three steps in the empty-state card.
- **Disclosure:** the native `details` element for "Words to watch" (closed by default). The model answer and the cultural tip are hidden until the learner reveals or checks.
- **Status banner:** the stale pair warning in the result header, and the "Stopped waiting" notice on the form.
- **Alert:** the error under the answer box and the error above the submit button.
- **Draft menu:** one button with a dropdown below `lg` ("Draft options"). Icon buttons from `lg`.
- **Tabs, dialogs, and sheets:** none on this page.

## Colour roles

Colours come from theme tokens (for example `bg-card`, `text-muted-foreground`, `border-border`). The code uses these roles:

- **Primary action:** the filled default button ("New challenge", "Check my answer", "Next challenge").
- **Secondary action:** the outline button (the reveal toggle) and the ghost buttons (Listen, the header actions).
- **Current step:** primary border, a light primary tint, and bold text. The step number is a filled primary circle. Done steps show a check mark in the same circle.
- **Future step:** plain border and muted text.
- **Correct verdict:** success border and a light success background.
- **Close verdict:** plain border and a muted background. This is a neutral tone, not a warning.
- **Incorrect verdict:** destructive border and a light destructive background.
- **Error:** destructive text and border.
- **Muted text:** hints, field labels, the privacy note, and the AI label.
- **Busy box:** primary border and light primary tint, with the spinner in primary.
- **Source accent:** a left border in primary at 40%, on the source line.
- **Stale or outdated:** the stale warning uses the muted background. Outdated feedback is shown at 60% opacity.

No colour codes are written in these files.

## Type and spacing rules the code relies on

- **Source line:** 18px, medium weight, with `whitespace-pre-wrap` and `dir="auto"` so it reads in either direction.
- **Instruction and feedback text:** 14px. Feedback is rendered as Markdown in compact size.
- **Labels and hints:** 12px, muted. The step strip is 12px.
- **Card padding:** 16px on phones and 20px from `sm`. The empty-state card is 20px and 24px.
- **Card gaps:** 16px between cards and inside the answer card.
- **User text direction:** the instruction, source line, answer, feedback, and tip use `dir="auto"`, so text in a right-to-left language is shown correctly.
- **Answer limit:** the answer box stops at 2000 characters (`ATTEMPT_MAX`). The box is at least 112px tall and can be resized vertically.

## Interaction rules

- **Progressive disclosure:** the settings group "More options", "Words to watch", the model answer, and the cultural tip are all closed until the learner asks for them.
- **Confirm or undo:**
  - **Clear saved draft** needs a second tap within four seconds. The label changes to "Tap again to clear" in the menu, or to "Confirm clear" on `lg`.
  - **Reset to defaults** is one tap, with no confirm.
  - **New challenge** and its example buttons replace the current challenge with no confirm and no undo.
  - See the exceptions below.
- **Keyboard:**
  - Ctrl/⌘ + Enter in the answer box runs the check.
  - The answer box, buttons, and selects are built from standard controls, so they should be reachable by Tab in page order. This was not tested.
  - The reveal button sets `aria-expanded`.
  - On phones, the feedback and the model answer are scrolled into view after they open.
- **Screen readers:**
  - The step list has the label "Challenge steps", and the current step is announced.
  - Feedback sits in a status region (`role="status"`). Errors sit in an alert region (`role="alert"`).
  - Each listen button announces "Read source text aloud" or "Stop reading source text aloud", with `aria-pressed` set while it plays.
  - The draft menu trigger has an `aria-label` that includes the save state, for example "Draft options. Draft saved locally".
  - Copy and Download show their text only from `sm` up. On phones the icon has the text hidden but still read by screen readers.
  - A hidden "Result ready" announcement is read when a new challenge is shown.
- **Reduced motion:** spinners use `motion-safe:` and run only when motion is allowed. The error slide-in on the submit area is disabled with `motion-reduce:animate-none`.
- **AI output:** the header says "AI-generated, so it can be wrong". The privacy note under the form says what is sent to the model. The model answer says "other wordings can be right too". The learner can edit the answer and check again, and can start a new challenge.

## Exceptions to webui/AGENTS.md

Each difference from the project rules is listed here, with the reason when the code gives one.

1. **Adopted design (whole screen).** `TranslationChallengePage.tsx` opens with an "Adopted design" comment from design-lab, dated 2026-12-30. It says the differences are deliberate: the three-step strip with one next-action line in the result, the worked example in the empty state, "Next challenge" as the main action once an answer is correct, and the form and AI note unchanged. These differences are not treated as failures. The rules on accessibility, keeping the learner's input, and not misleading the learner still apply, and they are checked above.
2. **Reset without a confirm.** "Reset to defaults" is one tap in `DraftStatus`, because this page does not set its `confirmReset` option. It also clears the current challenge and attempt. The project rules ask for a confirm or undo for destructive actions. The code gives no reason. Listed for review.
3. **New challenge without a confirm.** "New challenge", "Regenerate", "Next challenge", and the example buttons replace the current challenge, attempt, and feedback at once. There is no confirm and no undo. The code gives no reason. Listed for review.

Rules that are followed:

- **Desktop first:** the two-column layout from `lg` with a capped form column.
- **One primary action:** the filled button is the only primary button in the answer card. The reveal button is an outline button. Copy, Download, and Regenerate use the shared result-action style (Regenerate is a ghost button).
- **Touch size:** 44px buttons below `sm`.
- **States:** empty (with an example), loading (names the step and keeps the input), error (plain message, input kept), and success (next actions: copy, download, regenerate, check again, next challenge).
- **Theme tokens:** no hard-coded colours in the three files read for this page.
- **Icon buttons:** each has an `aria-label` or visible text for screen readers.
- **Errors and progress:** `role="alert"` for errors and `role="status"` for progress.
- **AI label and data note:** present.

## Not checked

- **Light and dark mode:** not checked on screen.
- **Contrast:** the colour roles are named above, but the contrast ratios were not measured.
- **Focus rings:** the focus style comes from the shared button and field components. It was not seen on screen.
- **Layout at real sizes:** the phone and desktop layouts are from the class names only. Not run at 1366 × 768, 1920 wide, or a phone width.
- **Real model output:** the text lengths and the look of the feedback were not seen with real model output.

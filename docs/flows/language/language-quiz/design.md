# Language Quiz: design

This file describes the layout on desktop and phone, the patterns, the colour roles, the type and spacing the code relies on, the interaction rules, and every difference from the project UI rules in `webui/AGENTS.md`. The layout was read from the code. It was not run in a browser, so the sizes below are what the code asks for, not what was seen.

## Layout on desktop

Checked by reading only, at 1366 by 768 and 1920 wide. Not run.

- Header: the title and description on the left, the draft controls on the right. The description is in a capped width.
- From 1024px (`lg`): two columns. The form column is at least 380px wide and sticks to the top. It is capped to the height left on screen, and it scrolls inside itself. The result column fills the rest. The page is at most 7xl wide.
- The Start button row sticks to the bottom of the form column.
- The result footer (summary and buttons) sticks to the bottom of the screen at every width.

## Layout on a phone and a tablet

- Below 1024px, the page has two pages, one at a time.
  - Form page: the full form. Start is sticky at the bottom (below 768px). "View last result" appears above the form when a test exists.
  - Result page: "Change settings" at the top and at the bottom, then the header, the result, and the footer.
- Below 768px (`md`), the quiz shows one question at a time. Numbered question buttons sit above the questions, with "Previous question" and "Next question" beside the footer buttons. The footer sits at the bottom, with safe-area padding.
- From 768px to 1023px, the result page shows every question at once. The quiz changes at `md`, but the page changes at `lg`.
- Answer options are one column below 640px and two columns from 640px.
- Below 1024px the empty result panel is hidden. The form then shows the three example buttons under the form.

## Patterns and where they appear

- **Card**: each question is a card (question text, options, and feedback) on the result page. The empty state is a dashed card with rounded corners.
- **Form**: the form column. It holds the pair bar, the Level and Situation selects, the Questions slider, the "More options" group, the Start button, and the privacy note.
- **Collapsible group**: "More options" (a button with `aria-expanded`, from `OptionalFields`). It opens itself when a saved "About you" or "Focus" value is restored, or when a field in it has an error.
- **Native disclosure** (`details` and `summary`): "Why these fit your level" above the questions, and "Past scores" under the result.
- **Radio group**: each question's options are a `radiogroup` of `radio` buttons.
- **List**: the Past scores rows, and the numbered question buttons on small screens.
- **Status box**: the "Writing your questions…" box with "Stop waiting", the "Stopped waiting…" notice, and the pair warning.
- **Alert**: the error above the Start button.
- **Next-step box**: a section labelled "Next step" with one suggestion and, sometimes, one button.
- **Toolbar**: the result actions (Copy, Download, Regenerate), labelled "Result actions".
- **Dialog, tabs**: none on this page.

## Colour roles

These are the theme token roles the code uses. No raw colour codes were found in the quiz files.

- **Primary action**: the default button (Start test, Check answers, Retry missed, Try {level} next).
- **Secondary action**: the outline button (Start over, Previous question, Next question).
- **Quiet action**: the ghost button (Change settings on small screens, the draft icon buttons, Regenerate in the result header, and Clear scores before its first tap).
- **Destructive action**: the destructive button, shown only after the first tap of a clear ("Tap again to clear all scores", "Tap again to clear").
- **Correct answer**: success tokens (`text-success`, `border-success/50`, `bg-success/10`), and the "Correct" feedback.
- **Incorrect answer**: destructive tokens (`border-destructive/50`, `bg-destructive/10`), and "Not quite" feedback.
- **Error**: destructive text on a light destructive tint with a border (the alert).
- **Selected option**: primary tint (`border-primary`, `bg-primary/10`) before checking.
- **Current phone question**: primary border and a primary ring.
- **Muted text**: hints, labels, the privacy note, the description, and the "AI-generated" line (`text-muted-foreground`).
- **Surfaces**: `bg-card` for the next-step box and cards; `bg-background` for the sample option tile and the sticky footer (tinted); `border-border` for dividers.
- **Busy status**: a light primary tint with a primary border and spinner.
- **Stop notice**: a muted background with muted text.
- **Focus ring**: `ring-ring`, shown as `focus-visible:ring-2`.

## Type and spacing the code relies on

- Page title: 2xl, semibold, tight tracking. Result title: lg, semibold.
- Summary line: small, muted. After checking: base, semibold, full-colour text.
- Question text: base, relaxed line height. Option text: small, or base on small screens.
- Blocks are separated by 16px (`space-y-4`). Options are in a grid with 8px gaps.
- Touch targets: 44px minimum on small screens (`h-11`, `min-h-11`, `size-11`). Options are 48px on small screens (`min-h-12`). The question buttons are 44px.
- Letters A to D are in a monospace font, muted.
- Question, title, and option text is set to `dir="auto"`, so mixed-script text reads in the right direction.

## Interaction rules

- **Confirm or undo**:
  - Clear saved draft and Clear scores need two taps within 4 seconds (`CONFIRM_WINDOW_MS`, 4000, in `DraftStatus.tsx` and `ScoreTrail.tsx`). The first tap changes the label.
  - Check answers locks the answers. Retry missed or Start over unlocks them.
  - Regenerate, Try next level, Start test (on success), and Reset to defaults have no confirm. See the exceptions below.
- **Progressive disclosure**: the rationale, Past scores, and "More options" are collapsed. On small screens one question is shown at a time.
- **Keyboard**:
  - Options are radio buttons. Arrow keys move the choice and the focus (a roving tab stop, starting at the chosen option or the first one).
  - Buttons and disclosures are native controls, so Enter and Space work on them.
  - Focus rings show on answer options and numbered question buttons.
  - After Check, focus moves to the summary line. After Start over and Retry missed, focus also moves to the summary.
  - On small screens, focus moves to the result page when a run finishes.
- **Screen reader**:
  - The summary line and the busy box are status regions. The busy box is polite.
  - Errors are alerts.
  - A hidden "Result ready" status is read when a test is ready.
  - Question buttons have full labels, such as "Question 2, not answered". The current question has `aria-current="step"`.
  - Icon-only buttons have labels: "Previous question", "Next question", "Draft options. …", "Reset form to defaults", and "Clear saved draft".
  - Correct and incorrect options carry hidden text ("Correct answer", "Your answer, incorrect").
- **Reduced motion**:
  - The error alert's slide-in is turned off with `motion-reduce`.
  - The spinner and the score bar's width change use `motion-safe`.
  - The scroll to a failed field uses the reduced-motion preference.
- **AI output**: labelled "AI-generated, so it can be wrong". The next-step text says "This is a suggestion from one short test, not a grade." The privacy note is shown under the Start button. The learner can regenerate a test. They cannot edit a question.

## Exceptions to webui/AGENTS.md

Each difference from the project UI rules is listed here. Where the code gives a reason, it is quoted. Where it does not, the entry says so.

1. **Reset to defaults has no confirm, and it clears the current test.**
   - Rule: destructive actions need a confirm that names the object, or an undo.
   - Code: `DraftStatus` has an opt-in second tap (`confirmReset`). This page does not set it. No reason is given in the code.
   - Status: exception without a stated reason. Open for review.

2. **Clear saved draft uses a two-tap confirm, but its label and confirm text do not name the test.**
   - Rule: the confirm names the object.
   - Code: label "Clear saved draft", confirm "Tap again to clear" (`DraftStatus.tsx`). The code comment says the label is named after what it removes on workspace pages. This page uses the classic layout, and the code gives no reason for the generic label here.
   - Status: partial exception. The two-tap confirm is present. The name is generic.

3. **Regenerate and Try {level} next replace the current test with no confirm and no undo.**
   - Rule: destructive actions need a confirm or an undo.
   - Code: no reason is given. The old test's answers are lost. Its score stays in Past scores if it was checked.
   - Status: exception without a stated reason. Open for review.

4. **Adopted design** (`LanguageTesterPage.tsx`, line 1, marked "Adopted design", by design-lab, dated 2026-12-30). It differs from the rules in three places:
   - After a check there is one next-step box with one primary button ("Try {level} next"). Retry missed and Start over are also shown in the result view, so there is more than one primary action there.
   - A "Past scores" list shows recent tests in this browser.
   - The empty state shows a labelled sample question in English.
   - The code gives these reasons: "after a check the learner gets one next step"; "a 'Past scores' list shows recent tests in this browser"; "the empty state shows a labelled sample question so the format is clear before the first run."
   - Under AGENTS.md, an adopted design is not failed for these differences. Accessibility, keeping input and data, and not misleading the user still apply. The sample is labelled as English and as an example. The next-step text says it is a suggestion, not a grade.

5. **Observed, not an exception.** The quiz's phone layout switches at 768px (`md`), while the page's two-page layout switches at 1024px (`lg`). The code gives no reason. Between 768px and 1023px the result page shows all questions at once.

Not an exception, but noted: the rules for AI features are met. The output is labelled, the data sent is named in a short note, and the learner can regenerate. The privacy note does not list the learner's goal. See `README.md`, Open questions.

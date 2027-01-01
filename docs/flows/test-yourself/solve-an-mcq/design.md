# Solve an MCQ: design

This file describes how Solve an MCQ looks and behaves. The project rules are in `webui/AGENTS.md` (section "UI and UX rules").

## Layout on desktop

- **Two columns** from the large breakpoint (`lg`): the form on the left, about 380 pixels wide, sticky; the solution on the right. Grid set in `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`.
- **Option rows**: each row is a guess button, the option field, and a mark slot in a single line. The guess button is a small square (36 pixels) on desktop and 44 pixels on phones.
- **Submit row**: sticky at the bottom of the form column on desktop.
- **Session list**: one centred column, about 4xl wide, opened before the form.

## Layout on a phone

- **Two pages, one at a time** (below `lg`): the form page with "Solve the Question" at the end, and the solution page. "New query" returns to the form; "View last result" opens the last solution. Labels from `ExplainerPageShell.tsx`.
- **Submit button**: sticks to the bottom of the screen while the form is open (`FormActions.tsx`).
- **Option rows**: the guess button and the option field sit side by side, the mark sits at the end of the row.
- **Touch size**: the section layout sets 44 pixels for buttons and fields on tablets and landscape phones (`layout.tsx`). Field text is 16 pixels to stop zoom on focus.
- **Example buttons**: full width, with wrapped text, 44 pixels tall.

## Patterns and where they appear

- **Example box**: a bordered card with three outline buttons. Shown only while the form is empty.
- **Paste splitter**: the Question field takes a whole pasted question and fills the fields. No separate control.
- **Option list**: one row per letter, with add and remove buttons below.
- **Folded panels**: "Or use a screenshot or photo" and "More options" (context). The screenshot panel is a native disclosure (`Disclosure`); the context panel is `MoreOptions`.
- **Mark chip**: a round green check (correct) or red cross (the person's wrong pick) at the end of an option row, with hidden text for screen readers.
- **Solution card**: a card with the heading "Solution", a green badge for the correct option, the reasoning, and actions.
- **Two-tap confirm**: "Next question" then "Clear and start new".

## Colour roles

- **Primary action**: "Solve the Question", and the guess button when picked. Tokens: primary.
- **Success**: the correct option badge, the "That is correct" line, the correct mark. Tokens: success.
- **Error**: the wrong pick mark, the "The correct option is" line in error colour, and alert boxes. Tokens: destructive.
- **Muted text**: hints, the AI label, the data note, the draft status. Tokens: muted-foreground.
- **Surface**: folded panels use a muted, translucent surface.

## Type and spacing

- Field text is 16 pixels on phones and tablets; desktop uses the smaller shared size.
- The solution heading is large and semibold.
- Spacing between form blocks is a regular gap. The option list has a gap of about 12 pixels.
- Hints are small and muted.

## Interaction rules

- **Two-tap confirm**: "Next question" (first tap) changes to "Clear and start new" (second tap). The label returns to "Next question" when focus leaves the button (`onBlur`). The explanation text changes to "This clears the question and options. Press again to start a new question."
- **Undo**: "Regenerate" gives a new solution; the guess can be changed or cleared by pressing its letter again.
- **Screenshot**: not saved between visits. The hint says so. The person must attach it again after a visit.
- **Keyboard**:
  - Option guess buttons are ordinary buttons with `aria-pressed`, and are described by the guess hint (`aria-describedby`).
  - Ctrl or Cmd with Enter runs the form in a multi-line field.
  - The option text fields are labelled "Option A" and so on.
- **Screen readers**: the marks have hidden words ("Correct answer", "Your pick, not correct"). Errors use `role="alert"`. Icon-only buttons have `aria-label` or `title`. The busy banner uses `role="status"`.
- **Reduced motion**: the spinner uses `motion-safe:animate-spin`.

## Exceptions to `webui/AGENTS.md`

The form carries an "Adopted design (design-lab, 2026-12-30)" comment. Its stated differences, taken from the source:

- **Guess on each option's own row**: one tap, with no separate guess section. Reason in the code: one tap, no separate section.
- **Example questions on the form page**, so phones see them too. Reason in the code: the phone result page is empty until a question is solved.
- **Marks on the option rows after a solve**, and a "Next question" step that clears the form after a result, with a two-tap confirm. Reason in the code: the marks show the correct option and the person's pick.

Not an exception: the two-tap confirm, the AI label, the data note, and the 44-pixel touch targets on phones follow `AGENTS.md`.

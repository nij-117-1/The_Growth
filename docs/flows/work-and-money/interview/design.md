# Interview: design

## Layout

**Desktop (1366 by 768 and wider).** The session list is one column. Inside a session, the setup sits on the left in a narrower column, and the result (question, review or report) sits on the right and is the larger area. The session header runs across the top of the result. On a running session, the setup folds away under "Set up a different interview", so the question is the main view.

**Phone.** One column. The profiles panel and the setup come first when no session is running. During a session, the question or review comes first, with the score and the buttons at the bottom. Buttons are at least 44 pixels high on phones and become smaller on wide screens.

## Patterns and where they appear

- **Folded panel (details)**: the profiles panel, "More options", "Stuck? Show a hint", "Want a different question?", "The question", "Score breakdown", "Scores by topic", each question in the report, and each interview in a profile's history.
- **Progress chips**: one per question in the session header.
- **Score display**: a large number with "out of 10" beside it, in the review and the report.
- **Form**: the setup and the profile editor, with labelled fields and hints.
- **Two-tap button**: "End interview", "Delete" on a profile, "New interview".
- **Status line**: busy and saved messages; the "differs from profile" line; the seed line.
- **Example card**: the pre-session example, marked "Example".
- **Report card**: trend badge, "Work on these next", and the list of questions.

## Colour roles

- Primary action: "Start interview", "Get feedback", "Next question", "See my report".
- Success: the stronger answer box and the saved tick in the report.
- Warning: the declining trend.
- Error text: failures and the "Could not…" messages.
- Muted text: hints, the footnote, the list of interviews.
- Surface: cards and boxes; the example card uses a dashed border.

Raw colour values are not used in this app's own code.

## Type and spacing

- Page title and card titles semibold; the question text is larger than body text.
- Score numbers are large and tabular so they line up.
- Field text is 16 pixels on tablets in the Work area.
- Folded summaries and buttons are at least 44 pixels tall on phones and tablets.

## Interaction rules

- Destructive actions use the two-tap pattern and name the object: deleting a profile names the profile and "its history"; ending or discarding a report says what will be lost.
- Starting again over a running session needs two presses; the first press explains what will be lost.
- Progressive disclosure: hints, the answer box for a new question, the score breakdown and the question log are folded.
- Keyboard and screen reader: the chips have hidden text for scored, current and to-come states; the review score is a status line; the answer box has a label and a tip linked to it; the profile pick button shows its pressed state.
- Ctrl+Enter or Cmd+Enter submits an answer, so a half-typed answer is not sent by accident on Enter.
- Focus moves to the next step after a review (the "Next question" button), so keyboard users keep their place.
- Reduced motion: the spinner on the answer button only turns when motion is allowed (`motion-safe`). The score bars are static.
- The report scrolls to its top on phones after it opens, so the score is seen first.

## Exceptions to the project UI rules (webui/AGENTS.md)

- The page carries an "Adopted design" note (design-lab, 2026-12-30). Its stated differences:
  - A real example instead of an empty message before the first interview.
  - A per-question progress strip in the session.
  - A one-press "Use my CV" fill from the CV Builder.
  - The form and the saved profiles are otherwise unchanged.
- The report's "New interview" is a two-tap action with a note about unsaved work, in line with the house style.
- The example question and its feedback are fixed text, labelled as an example, and never sent to a model.

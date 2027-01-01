# Decision journal: flow

## Steps

1. **Open the page** at `/personal/decisions`. The write form is on the left (or first on phones); the decisions are on the right (or below).
2. **Write a decision**: the choice, what you expect by the check date, how sure you are, and the check date. Optional: other options, and what could go wrong.
3. **Save decision**. "Saved. It will wait here for its date." appears.
4. **Come back on the check date**: the decision is under "Ready to check". Record what happened, and compare it with what you expected.
5. **Read the summary** ("How your guesses turned out") after three checks.
6. **Delete** a decision (two taps) if you no longer need it.

### Branches

- No decisions yet: the empty state shows an example; "Use this example" fills the form (it does not save).
- Ready to check: the "Check what happened" part is open on the card.
- Waiting: the card says "Check on {date}.".
- Checked: the card shows the result and its outcome label.
- Limit of 200 decisions: the server refuses with "You can keep 200 decisions. Delete one first."
- Save fails: the text stays and the error shows.

## Page: Decision journal (`/personal/decisions`)

### Identity

- Route: `/personal/decisions`
- Source: `webui/src/app/(authenticated)/personal/decisions/page.tsx` (server). Client components in `webui/src/features/gym/decisions/components/`.
- Route group `(authenticated)` is not in the URL.

### Purpose

Help the person make a choice, say what they expect, and come back to see what really happened.

### Layout regions

1. Back link: "← Think".
2. Page header (shared `PageHeader`: icon, title, description).
3. Scope note.
4. Two columns on wide screens: write form (left) and the person's decisions (right). On phones, decisions that are ready to check come above the form.

### On-screen text

Page (`decisions/page.tsx`):

- Back link: "← Think".
- Title: "Decision journal".
- Description: "Write what you expect now, then compare with what happens. Private to your account. No AI reads it."
- Scope note: "Shared across all your skills on purpose. A decision is about your life, not one subject."

Write form (`DecisionForm.tsx`):

- Heading: "Write down a decision".
- "What are you deciding, and what did you choose?" (placeholder "e.g. I will take the evening course, not the weekend one.").
- "What do you expect to happen by the check date?" (placeholder "e.g. I attend at least 3 of the first 4 classes.").
- Legend: "How sure are you?" Options: "50%", "60%", "70%", "80%", "90%", "99%".
- "When will you check what happened?" (date; cannot be before today).
- Disclosure: "Add other options or what could go wrong (optional)". Fields: "What else could you do?" (placeholder "e.g. Weekend course; wait three months.") and "Imagine it went badly. What was the reason?" (placeholder "e.g. Work ran late on class days.").
- Button: "Save decision" (or "Saving…").
- Saved line: "Saved. It will wait here for its date."
- Error lines: "Could not save. Your text is still here, so try again."; server: "Write the choice, what you expect and a date to check."; "You can keep 200 decisions. Delete one first."

Empty state (`Journal.tsx`):

- Title: "No decisions written yet".
- Text: "Start with a small one, such as what to cook for guests. Example:" with "Choice:" and "Expect:" lines.
- Button: "Use this example".
- Example values (`DecisionForm.tsx`): choice "I take the evening course, not the weekend one."; options "Weekend course; wait three months."; expect "I attend at least 3 of the first 4 classes."; risk "Work ran late on class days."; how sure 70%.

Groups (`Journal.tsx`):

- "Ready to check", "Waiting for their date", "Checked".

Decision card (`DecisionCard.tsx`):

- Waiting or ready line: "Ready to check since {date}." or "Check on {date}.".
- "Expected:" followed by the expectation and "({n}% sure)".
- "Other options: {text}"; "Could go wrong because: {text}".
- Result: the outcome label and the text. Outcome labels: "As I expected", "Partly", "Not as I expected".
- Check section (ready only): summary "Check what happened" (open when ready).
- Check form (`ReviewForm.tsx`): "What really happened?"; legend "Compared with what you expected"; options "As I expected", "Partly", "Not as I expected" (default "Partly"); button "Save what happened" (or "Saving…").
- Check errors: "Could not save. Your answer is still here, so try again."
- After a check: "Check saved. It moved to Checked."
- Delete: "Delete", then "Tap again to delete this decision". Failure: "That did not work. Try again."

Calibration (`Calibration.tsx`, shown from three checked decisions):

- Heading: "How your guesses turned out".
- "Of {n} checked: {yes} as expected, {partly} partly, {no} not as expected."
- When any decision at 90% or more has been checked: "When you were 90% or more sure: {n} of {total} as expected."
- Footnote: "Small numbers. Use this to notice patterns, not to judge yourself."

### States

- **Loading**: none; the list comes from the server with the page.
- **Empty**: the example empty state.
- **Error (save or check)**: an alert line under the form or the check form; text is kept.
- **Success**: "Saved. It will wait here for its date." under the form; "Check saved. It moved to Checked." above the decisions list.

### Actions

- **Save decision**: creates a waiting decision. No confirm.
- **Use this example**: fills the form with the example; the check date is kept. Not saved until "Save decision".
- **Save what happened**: records the result and outcome. No confirm; the card moves to Checked on refresh.
- **Delete** (two taps): removes the decision and its activity entries.

### Data on this page

See [data.md](data.md) for the decision fields.

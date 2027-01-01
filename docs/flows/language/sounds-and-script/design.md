# Sounds and Script: design

## Layout

- **Desktop**: one column capped at about 1024 px (`max-w-5xl`). Letters sit in a grid inside each group: one column on phones, two from `sm`, three from `lg`. The next-group card sits in a row (text left, button right) from `sm`.
- **Phone**: one column. Buttons for the next group and the build bar are full width. Letter cards stack.
- Tabs are a row of buttons that wraps on phones.
- The drill's reading box is centred with a maximum width (about 384 px).

## Patterns

- **Tabs**: a group of toggle buttons (`aria-pressed`); the active one uses the secondary style.
- **Group disclosure**: each group is a native `<details>` with its title and, when known, a "Learned" or "{right} of {total} last time" note. The first group is open by default.
- **Letter card**: a bordered box with a large character, its reading, a listen control, and (where there is one) an example line and buttons.
- **Next-group card**: a bordered card with a small-caps label, a progress bar, a large group title and one action.
- **Drill card**: a bordered card with a large character (or a listen control in hear mode), four choices in a row of large buttons, and feedback below.
- **Result panel**: a bordered card with one line of result and lists of letters and buttons.

## Colour roles

- **Primary action**: "Start", "Check these {n} letters" (on the next-group card), "Mixed round", "Next".
- **Primary action (build bar)**: "Build my chart" or "Add examples and tips" while nothing is saved yet. After saving, the same button is outlined and reads "Regenerate".
- **Outline action**: "Check these {n} letters" inside a group.
- **Learned**: success colour with a check mark.
- **Right answer**: success text ("Right.").
- **Wrong answer**: destructive text ("Not quite.") and, for the choice buttons, the chosen wrong one is outlined in the destructive colour.
- **Progress bar**: primary fill on a muted track.
- **Muted text**: explanations, readings, and counts.

## Type and spacing

- Heading: `text-xl` on phones and `text-2xl` from `sm`, bold.
- Large script characters: `text-3xl` in letter cards, `text-4xl` in the pairs tab, `text-6xl` in the drill.
- Readings: medium weight in letter cards; muted below.
- Spacing: `space-y-4` between page blocks; `space-y-2` between groups.

## Interaction rules

- No confirm for "Regenerate". It replaces the saved AI notes for that script. The built-in letters are not affected.
- Answers are final for each question: a choice or the check button locks the question.
- Progress is kept per script and pair in the browser.
- Keyboard: tabs, groups, choices and the reading box are reachable; the reading box has a label ("Reading").
- Status: the build button shows its busy text; the build error uses `role="alert"`; the drill's "Question {n} of {total}" line is plain text.
- Reduced motion: the progress bar animates only when motion is allowed (`motion-safe`).
- Script characters are shown with the language attribute so screen readers use the right voice.

## Exceptions to the project UI rules (`webui/AGENTS.md`)

- The file is marked "Adopted design (design-lab, 2026-12-30)". The comment says it differs on purpose: a "next group" card leads the page, each group shows whether it is learned and can be checked on its own, and a round ends with the letters missed and the next group, instead of a reference chart and a separate drill with no progress. Reason given in the code comment.
- No exception found for the AI rules: the build bar states that the pair, level and goal go to the model, and labels the output as AI-generated, before and after the button. The code gives no comment on the placement of the bar above the tabs.

# Sounds and Script: flow

## Order of pages and steps

1. Open `/linguistic/sounds`. The heading, the pair bar, and (when a pair is chosen) the script buttons, the next-group card, the build bar and the tabs.
2. **Build** (only for scripts without a fixed list, or to add examples and tips): "Build my chart" or "Add examples and tips". The model is called once; the result is kept.
3. **Letters** tab (default): the groups. Open a group to see its letters. Each letter shows its reading, how to say it, an example word, and buttons.
4. **Easy to confuse** tab: the pairs, each with a tip.
5. **Practise** tab: choose groups and mode, then "Start". Ten questions per round.
   - A wrong answer is saved as a mistake at once.
   - At the end: "{n} of {total} right." Then "Letters to go over again" (if any missed), and buttons to practise those, to check the next group, or to go again.
6. Progress: a group counts as learned after a round with at least 80 percent right. The next group card and the group list update.

## Page 1: Sounds and Script (`/linguistic/sounds`)

### Identity

- Route: `/linguistic/sounds`.
- Source: `webui/src/app/(authenticated)/linguistic/sounds/page.tsx` (server component), which renders `features/linguistic/sounds/components/SoundsPage.tsx` (client).
- Route group `(authenticated)` is not in the URL.

### Purpose

Teach a writing system a few letters at a time, and check the learner on their own groups.

### Layout regions

1. Heading and one sentence.
2. Pair bar (`ToolLanguagePair`).
3. Script buttons (only when the language has two fixed scripts).
4. Next-group card ("Your next group").
5. Build bar: a sentence about the AI and a button.
6. Tab buttons: "Letters", "Easy to confuse", "Practise".
7. Active tab content.

### On-screen text

**Heading**

- "Sounds and Script"
- "Learn a few letters at a time, hear them, and check yourself."

**Next-group card** (`aria-label` "Your next group")

- "Next · {learned} of {n} groups learned"
- Progress bar label "Groups learned"
- Group title, then the readings joined with " · " and "Learn them on the Letters tab, then check them here."
- Button: "Check these {n} letters"
- When all are learned: "All {n} groups learned." and "Mix them all in one round to keep them fresh." with the button "Mixed round".

**Build bar**

- Before any AI notes, for a fixed script: "The letters and readings are built in. AI can add how to say each one, example words and tips. Your language pair, level and goal are sent to the model."
- For another language, before the chart: "AI builds the chart for {language} once and saves it. Your language pair, level and goal are sent to the model."
- After: "Explanations and examples are AI-generated and saved. Check anything that looks odd."
- Buttons: "Add examples and tips" (fixed script), "Build my chart" (other language), "Regenerate" (after saving). While running: "Writing examples and tips…" or "Building your chart…".
- Error: the message in an alert.

**Tabs**

- "Letters", "Easy to confuse", "Practise".

**Letters tab (`Chart.tsx`)**

- Group: its title; "Learned" (after a passed round), or "{right} of {total} last time".
- Letter: the character, its reading, "Listen" (button), how to say it, the example ("{example} ({reading}): {meaning}"), "Word" (listen to the example), "Save word".
- "Check these {n} letters" (under each group).

**Easy to confuse tab (`Pairs`)**

- Each pair: two characters with readings and "Listen" buttons; then the tip.

**Practise tab (`Drill.tsx`)**

- "Groups to practise" (group toggles); "Drill type": "See it, give the reading", "Hear it, pick it"; checkbox "Type the reading instead of picking"; "Start".
- Question: "Question {n} of {total}" and, in retry, " (letters to go over)".
- Hear mode: "Play sound" button.
- Reading box: label "Reading"; "Check".
- Feedback: "Right." or "Not quite." then "{char} reads “{reading}”."
- Buttons: "Next" (or "See result" on the last question).
- Result: "{right} of {n} right." or "Nothing in these groups can be asked this way. Pick other groups."
- "Letters to go over again"; "Practise the {n} I missed"; "Check next: {group}"; "Again"; "Change groups or drill".

### States

- **No pair**: only the pair bar.
- **Pair, no chart yet** (other language): the build bar and "Your chart will appear here: for example, the letters of the alphabet in groups of five, each with its sound and a word."
- **Loading**: "Building your chart…" or "Writing examples and tips…" on the button.
- **Error**: the message in an alert under the build bar.
- **Success**: the tabs with the content; the build bar says AI-generated.
- **Drill (round)**: the question, the choices or the reading box.
- **Drill (result)**: the result panel above.

### Actions

- Script button: switches the script (buttons are "pressed" when active).
- "Build my chart" / "Add examples and tips" / "Regenerate": calls the model and saves. "Regenerate" replaces the saved notes for the script. No confirm.
- Group toggle: selects groups for the drill.
- "Start": starts a ten-question round. No confirm.
- "Listen", "Word", "Play sound": read aloud.
- "Save word": saves an example to My Words.
- Answer: checked at once; a wrong answer is saved as a mistake.
- "Next" / "See result": moves on; the last one saves the practice and updates group progress.
- "Practise the {n} I missed": starts a round with only the missed letters (not counted toward group progress).
- "Check next: {group}": selects the next group and starts it.
- "Change groups or drill": returns to the setup.

### Data on this page

See `data.md`: the notes or chart, the group progress, mistakes and practice entries.

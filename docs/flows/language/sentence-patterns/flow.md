# Sentence Patterns: flow

## Order of pages and steps

1. Open `/linguistic/patterns`. The pair bar, the topic box, the starter buttons and the "Show pattern" button are shown.
2. **Ask for a pattern**: type a topic (optional) and press "Show pattern", or press a starter. While it is made: "Preparing a pattern in {language}…".
3. **The pattern**: the pattern with its reading, meaning and explanation; then the drill; then the examples.
4. **Drill**: six cues, one at a time.
   - Type the sentence → **Check** → "Correct." (match), or "That is not one of the listed answers. Edit it, or check your version (the sentence is sent to an AI model)." (no match).
   - On no match: edit and check again, **Check my version** (AI check), or **Show answer**.
   - **Next** (or **Finish** on the last cue).
5. **Drill finished**: "Drill finished: {right} of {total} right." Then **Next pattern** (new pattern) or **Drill again** (same cues).
6. **Another pattern** (small screens): returns to the form.

## Page 1: Pattern Drill (`/linguistic/patterns`)

### Identity

- Route: `/linguistic/patterns`.
- Source: `webui/src/app/(authenticated)/linguistic/patterns/page.tsx` (server component), which renders `features/linguistic/patterns/components/PatternPage.tsx` (client).
- Route group `(authenticated)` is not in the URL.

### Purpose

Teach one sentence pattern, then practise it with six cues until it comes easily.

### Layout regions

1. Pair bar (`ToolLanguagePair`).
2. Header: "Pattern Drill" and its description (from the shell).
3. Form (left column on desktop from `lg`; its own view on phones): the topic box, the starters (before a pattern), the "Show pattern" button, and the note.
4. Result (right column on desktop from `lg`; its own view on phones, opened by a button): the pattern card, the drill card, the examples card, and the footnote.
5. Empty result (before a pattern): the empty-state card with an example.

### On-screen text

**Header**

- "Pattern Drill"
- "Take one sentence pattern and swap words until it comes easily."
- Busy: "Preparing a pattern in {language}…"
- Back label on small screens: "Another pattern"

**Form**

- Label "What do you want to say? (optional)"; placeholder "e.g. ask for something, say what I like". Max 200 characters.
- Starter legend: "Or start with a common one"; buttons "Ask for something", "Say what I like", "Ask where something is", "Ask for the bill", "Say sorry or thank you".
- Submit: "Show pattern" (pending: "Preparing…").
- Note: "Your request, language pair, level and goal are sent to an AI model. A pattern is saved, so the same request shows it again."
- After a pattern: "Give me a different pattern".

**Pattern card**

- The pattern (large), its reading (if any), its meaning, and its explanation.

**Drill card (`DrillRound.tsx`)**

- "Your turn: {n} of {total}"
- The cue (large).
- "Word to use: " followed by the word, its reading in brackets if any, " = " and its meaning.
- Input placeholder: "In {language}, or romanized" (when the script has a reading) or "In {language}". Label "Type the sentence in {language}".
- Buttons: "Check" (submit), "Check my version" (after no match; pending "Checking…"), "Show answer".
- No match: "That is not one of the listed answers. Edit it, or check your version (the sentence is sent to an AI model)."
- Feedback after an answer: "Correct." or "Here is the answer. It will come back in your review." or "AI check: your version works." or "AI check: not quite."; then the AI feedback; "Corrected: {corrected sentence}" (if not correct); then the accepted answer and its reading; "Listen" (label "the answer"); "Next" or "Finish".
- End: "Drill finished: {right} of {total} right."; "The sentences you missed go to your review." (if any missed); "Next pattern" (pending "Preparing…"); "Drill again"; "A new pattern is made by an AI model, like the first one."

**Examples card**

- Heading "Examples"; each example: the sentence (large), its reading, its translation, and "Listen".

**Footnote**

- "AI-generated. Check anything important with a teacher or dictionary."

**Empty result (`EmptyResult`)**

- "Your pattern will appear here"
- "For example “___ please”: see it used, then make your own sentences with water, coffee and tickets."

### States

- **Empty**: the empty-result card and the starters.
- **Loading**: the busy label "Preparing a pattern in {language}…" with a stop control (from the shell); the button reads "Preparing…".
- **Error (pattern)**: the message under the form actions (from `FormActions`).
- **Error (check)**: the message in an alert; the typed text is kept.
- **Success**: pattern, drill, examples.
- **Drill done**: the finished card.

### Actions

- "Show pattern": makes or loads the pattern for the topic (no confirm).
- A starter button: fills the topic and makes the pattern at once.
- "Give me a different pattern": asks for a new pattern (fresh, no confirm). The previous pattern is replaced on screen and in the saved result.
- "Check": checks the typed sentence in the browser. Saves nothing by itself.
- "Check my version": asks the model to judge the typed sentence. Saves a mistake if it is judged wrong.
- "Show answer": shows the accepted answer and saves a mistake.
- "Next" / "Finish": moves to the next cue; "Finish" saves the practice.
- "Next pattern": asks for a new pattern. "Drill again": restarts the same cues.
- "Listen": reads the accepted answer or an example aloud.

### Data on this page

See `data.md`: the pattern, the form, mistakes, and practice entries.

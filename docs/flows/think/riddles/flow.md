# Riddles: flow

## Order of pages

1. `/think/riddle`: the only page. It shows one of two views:
   - **Start view** (no open riddle): the "Think sideways" card with the settings, and the warm-up example below it.
   - **Riddle view** (a riddle is open): the riddle, the answer area, and the next actions. The settings sit in a disclosure below.
2. The riddle record (counts and history) beside the riddle on wide screens, once there is any history.
3. A status bar shows while a request runs, with "Stop waiting".

Branches:

- The saved riddle is still loading: a grey placeholder with the label "Loading your riddle" shows.
- A riddle is finished (solved or given up): the answer box is replaced by the next actions.
- The riddle is solved on the first try with no hints: a button offers one level harder (if there is one).
- The riddle is given up: a button offers one level easier (if there is one).
- A reply arrives after a new riddle was written: it is dropped.

---

## Page: Riddle Generator

**Identity**

- Route: `/think/riddle`, with an optional `session` query value.
- Source: `webui/src/app/(authenticated)/think/riddle/page.tsx`, with `webui/src/features/practice/riddle/components/pages/RiddlePage.tsx`.
- Route group: `(authenticated)` is removed. The URL is `/think/riddle`.
- Server component for the route; the page component is a client component.

**Purpose**

- Write a riddle, check the person's guesses, give hints and the solution on request, and keep the person's riddles.

**Layout regions**

1. Header: the title "Riddle Generator", the session bar, and the draft status.
2. Main column: the status bar, then the start view or the riddle view.
3. Record column (wide screens, when there is a record): the counts and the history.

**On-screen text**

Source: `webui/src/features/practice/riddle/components/pages/RiddlePage.tsx` unless noted.

- Page title: "Riddle Generator".
- Start card:
  - Heading: "Think sideways".
  - Text: "Crack a fresh riddle, take a hint only when stuck, and learn the twist you missed."
  - Settings (`RiddleSettings.tsx`):
    - Difficulty legend: "Difficulty". Choices: "Surprise me" (random), "Novice", "Intermediate", "Expert", "Genius".
    - Theme label: "Theme (optional)". Placeholder: "e.g. lighthouses, space". Group label for ideas: "Theme ideas".
    - Riddle type label: "Riddle Type". Choices (`options.ts`): "Random", "Classic Riddle", "Wordplay", "Logic Riddle", "Lateral Riddle", "Cryptic Clue".
    - Thinking skill label: "Thinking skill". Choices: "Random", "Verbal", "Mathematical", "Spatial", "Lateral".
    - Submit button: "Give me a riddle" (no riddle yet) or "New riddle" (a riddle is open). While writing: "Crafting the riddle…".
- Example card (`RiddleExample.tsx`):
  - Label: "Warm up · example, not AI-written".
  - Riddle: "I have keys but open no locks. I have space but no room. You can enter, but never go inside. What am I?"
  - Disclosure: "Show the answer". Inside: "A keyboard." and "The twist: every word has a second meaning. Look for that in your own riddles.".
- Status bar (while a request runs): "Crafting the riddle…", "Checking your answer…", or "Finding a hint…". Button: "Stop waiting".
- Loading placeholder: label "Loading your riddle".
- Riddle view (`RiddleResult.tsx`):
  - Disclosure above the riddle settings: "Change level or theme".
  - Hidden heading: "The riddle".
  - Verdict line: "Correct" or "Not quite", then the latest answer in quotation marks.
  - "Look at it another way" (after a wrong answer).
  - Solved line (solved and not given up): "Solved in {n} attempt(s)", followed by " with {n} hint(s)" when hints were used, then ". Nice work!".
  - Solution box (after the solution is opened or given up): heading "Solution", then the solution text, then "The mental hook:" and the trigger.
  - Button "See the explanation" (before the solution is opened).
  - Next button: "Next riddle", or "Writing the next one…" while it runs.
  - Level button: "Try a harder one ({level})" after a first-try solve, or "Try an easier one ({level})" after a give-up.
  - Answer label: "Your answer". Placeholder: "Type your answer…" (first) or "Try a different answer…" (later).
  - Note under the answer box: "Your answer and this riddle are sent to your AI model to be checked." and, on large screens, " Press Enter to check.".
  - Check button: "Check answer", or "Checking answer…" while it runs.
  - Hint button: "Get a hint", "Finding a hint…" while it runs, or "Another hint" after the first hint.
  - Give-up button: "Give up". After the first tap: "Tap again to reveal".
  - Counts line: "{n} guess(es) · {n} hint(s) used".
  - Disclosure: "All your guesses ({n})". Inside each guess: "Correct" or "Not quite".
- Record column (`RiddleHistory.tsx`, and the counts in `RiddlePage.tsx`):
  - Counts: "Played", "Solved", "First try".
  - Label of the record: "Your riddle record".
  - Disclosure: "Past riddles ({n})". Each row shows the riddle start, a status ("Solved", "Solution revealed", or "Not solved"), and "{n} try" or "{n} tries".
  - Row buttons: "Open again" (finished riddles) or "Continue this riddle" (not finished).
  - Clear history: "Clear history". After the first tap: "Tap again to delete {n} riddle(s)".
- Alerts: the request error text shows in an alert. The generate error shows beside the "Next riddle" button once the riddle is finished.

**States**

- Empty (no riddle): the start card and the example. No record is shown.
- Loading (page data): the placeholder "Loading your riddle".
- Loading (writing): the status bar says "Crafting the riddle…". The open riddle, if any, stays on screen.
- Loading (checking or hinting): the status bar names the step. The typed answer stays.
- Error (writing fails): the alert shows the message. The settings are kept.
- Error (checking or hinting fails): the alert shows under the answer area. The typed answer is kept.
- Success (riddle written): the riddle view. The riddle's text is the first thing on screen.
- Success (solved): the "Solved in …" line, and the next actions.

**Actions**

- "Give me a riddle" / "New riddle": writes a riddle with the settings. Archives the open one first.
- "Check answer", or Enter (without Shift) in the answer box: checks the answer. Ignored when the box is empty or a check is running.
- "Get a hint": asks for one hint. Hints are kept in order.
- "See the explanation": opens the solution. Counts as giving up when the riddle was not solved.
- "Give up" (two taps): opens the solution and marks the riddle as given up.
- "Next riddle": writes a riddle at the same level.
- "Try a harder one" / "Try an easier one": writes a riddle at the next or previous level.
- "Stop waiting": stops waiting for every request in the browser. The server may still finish, but nothing new is shown.
- Record row: "Open again" / "Continue this riddle" brings the riddle back. The open one moves to the history.
- "Clear history" (two taps): clears the history list.
- Draft status control (reset or clear): archives the open riddle and clears the form.

**Data on this page**

- The form values, the open riddle, the history. See `data.md`.

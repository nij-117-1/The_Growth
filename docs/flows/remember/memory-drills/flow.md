# Memory Drills: flow

## Pages in order

1. **Hub**: `/remember/memory`. One suggested drill and the list of drills.
2. **Drill**: `/remember/memory/words`, `/numbers`, `/names`, or `/list`. Start, study, recall, check, result.
3. **Palace**: `/remember/memory/palace`. Documented in [Memory Palace](../memory-palace/README.md).

Round steps inside a drill (one page, four phases):

1. **Start**: the level, the number of items, three steps, and a worked example.
2. **Study**: the items are shown with a study clock. Press "Hide and recall" when ready.
3. **Recall**: a text box (or the name fields for names). Press "Check my answer".
4. **Result**: marks, score, level change, save status, and the next step.

Branches:

- Hub → Start on the suggested drill → page 2.
- Hub → a drill card → page 2.
- Page 2 → Again → a new round of the same drill (page 2 start).
- Page 2 → "Start …" on the suggested next drill → that drill's page 2.
- Page 2 → "Memory Drills" back link → page 1.
- Save fails → "Try saving again" keeps the result on screen.
- Unknown drill name in the address → "not found" page.

---

## Page 1: Hub

### Identity

- Route: `/remember/memory`.
- Source: `webui/src/app/(authenticated)/remember/memory/page.tsx`. Component: `MemoryHub.tsx`.
- Server component that reads the log; `MemoryHub` renders it.
- Route group `(authenticated)` removed: `/remember/memory`.
- Browser title: "Memory Drills".

### Purpose

Show the one drill to do next, and each drill's level and last result.

### Layout regions

1. Heading, the intro line, and the note on shared levels.
2. "Next up" card with one Start button.
3. Grid of drill cards (one per drill, five cards including palace).
4. Footer text and the progress link.

### On-screen text

- Heading: "Memory Drills".
- Intro: "Learn one technique, study, hide, then recall by typing. New here? Start with Words."
- Shared note: "Your levels and palaces are shared across all your skills. They train technique, not subject content."
- Next-up label: "Next up". Button: "Start <drill title>".
- Card text: the drill's blurb (from `exercises.ts`), the level line ("Level N · last round X of Y" or "Level N · not tried yet").
- Footer: "These train specific memory techniques. They do not measure intelligence."
- Footer link: the progress page.

### States

- **Empty (no rounds yet)**: every drill shows "Level 1 · not tried yet". "Next up" suggests Words.
- **Loading**: `loading.tsx` shows "Loading Memory Drills and your levels…".
- **Error**: `error.tsx` shows "Could not load Memory Drills", "Your saved levels and palaces have not changed. Please try again.", and "Try again".
- **Success**: cards with levels and last results.

### Actions

- Start / drill card: opens page 2 for that drill. No confirm.
- Progress link: opens the progress page.

---

## Page 2: Drill

### Identity

- Route: `/remember/memory/[exercise]`, where exercise is `words`, `numbers`, `names`, or `list`.
- Source: `webui/src/app/(authenticated)/remember/memory/[exercise]/page.tsx`. Component: `DrillTrainer.tsx`.
- Server component that loads the level and recent rounds.
- Browser title: the drill title followed by " | Memory Drills".

### Purpose

Run one round of a drill at your level, then show how you did.

### Layout regions

1. Back link "Memory Drills".
2. Drill title and technique line ("Technique: …").
3. Round panel (changes with the phase).
4. Recent rounds (score bars, newest first).
5. "Now use it on something of yours" box.

### On-screen text, start phase

- Level line: "Level N: <size> <unit>." Units: "words", "digits", "people", "items".
- Steps list: "Study the <unit> for as long as you like.", "Hide them and type them back.", "Check, and see what you missed."
- Example box label: "Example, not your drill:".
- Start button: "Start".

### On-screen text, study phase

- Heading: "Study these".
- Study clock: "Study time: <N>s. Take as long as you like."
- Words list shows each word. Digits show in groups of three. Names show a face, the name, and the feature text.
- Button: "Hide and recall".

### On-screen text, recall phase

- Words: label "Words, separated by spaces, commas or new lines". Prompt: "Type the <N> words, in any order".
- Digits: label "Digits". Prompt: "Type the <N> digits, in order".
- Names: each field labelled "Name of the person who <feature text>". Prompt: "Who is each person?"
- List: prompt "Type the list in the same order".
- Empty answer: "Nothing typed yet. Press the button again to see the answers anyway."
- Button: "Check my answer".

### On-screen text, result phase

- Each mark: "Right", "Missed", or "Missed. You typed “<text>”".
- Extra entries: "Not on the list: <words>".
- Level change: "Up to level N.", "Down to level N.", or "Staying at level N." (with ", the top level" at level 10).
- Save status: "Saved to your progress." or "Saving…"; on failure "This result could not be saved." with "Try saving again".
- Button: "Again".
- Next drill: a link to the suggested drill (hidden when there is none).

### States

- **Empty (no rounds)**: "No rounds yet. Your first round sets your level."
- **Loading**: the shared loading line.
- **Error**: the shared error screen for the drill (same text as the hub error).
- **Unknown drill**: the page shows not-found.
- **Saving**: "Saving…" on the button.
- **Save error**: "This result could not be saved." and "Try saving again". The result stays on screen.
- **Success**: "Saved to your progress.", the new level, and the next step.

### Actions

- Start: begins the study clock. No confirm.
- Hide and recall: ends study. No confirm.
- Check my answer: scores the text. If nothing is typed, the first press shows the warning; a second press checks anyway.
- Again: a new round at the current level.
- "Now use it on something of yours": opens a form, "What you want to remember" (text field), and "Save to spaced review". Success: "Saved. It will come back for review." and the link "Open review".

---

## Page 3: Palace

Documented in [Memory Palace](../memory-palace/flow.md). The drill list includes it as a sub-app.

---

## Sub-flow: what each drill shows

- **Words**: a list of words in a grid. Level sets the count (6 to 24 words).
- **Numbers**: digits in groups of three with a space between groups. Level sets the count (4 to 13 digits).
- **Names and faces**: a card per person with a face, the name, and a feature. Level sets the count (3 to 12 people).
- **Shopping list**: a numbered list, in order. Level sets the count (4 to 13 items).

## Data on these pages

See [data.md](data.md).

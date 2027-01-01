# Create mnemonics: flow

## Pages in order

1. **Form**: `/remember/memory-helper`. Enter facts, choose a technique, press Create Mnemonics.
2. **Result**: same page, below the form. Hooks, explanation, plan, save, and download.
3. **Saved set**: `/remember/memory-revision/<id>` (another app, reached from "Test yourself on this set").

Branches:

- Example button → fills the form and runs it → result.
- Topic shorter than 5 characters → the form's error "Topic must be at least 5 characters" when submitted.
- Generate fails → error shown; the text stays.
- Result → Save for revision → saved; the button becomes "Test yourself on this set".
- Result → Save fails → "Could not save this set. Please try again."
- Result → Reset → asks for confirmation, then clears the form and this run's result.
- Result → Clear → clears the form and this run's result.

---

## Page 1 and 2: Form and result

### Identity

- Route: `/remember/memory-helper`.
- Source: `webui/src/app/(authenticated)/remember/memory-helper/page.tsx`. Component: `MemoryHelperPage.tsx`.
- Server component shell; the page component is a client component.
- Route group `(authenticated)` removed: `/remember/memory-helper`.
- Browser title: "Create mnemonics | Memory".
- Page heading (in the shared header): "Memory".

### Purpose

Turn facts into memory hooks and a review plan, then save the set for review.

### Layout regions

1. Page header: "Create mnemonics" and its one-line description.
2. Example buttons ("Or try an example").
3. Form: "Facts or Data to Memorize" (text area), "Mnemonic Technique" (picker with a one-line guide), and the "Create Mnemonics" button. Reset and Clear controls.
4. Result (after generation): explanation, hooks, retention plan, calendar download.
5. Save control (Save for revision or the link to the saved set).
6. Empty state when there is no result yet.

### On-screen text

Header and form:
- Heading: "Create mnemonics".
- Description: "Paste what you must remember. Get a memory hook for each item, then save the set and test yourself later."
- Busy label: "Building memory hooks…".
- Field label: "Facts or Data to Memorize". Placeholder: "Paste the facts, terms, or list you need to remember…".
- Field label: "Mnemonic Technique".
- Notice under the picker: "Your text is sent to the AI model set up for your account to create these mnemonics."
- Button: "Create Mnemonics". While running: "Building memory hooks…".
- Examples heading: "Or try an example". Buttons: "The 8 planets" and "Spanish ser, estar, ir".
- Validation: "Topic must be at least 5 characters".

Technique guide (one line each, shown under the picker):
- "Best Fit": "The assistant picks the technique that suits your content."
- "Method of Loci": "Place each item in a room or route you know well."
- "Peg Words": "Link each item to a rhyming number-word image (one = bun, two = shoe)."
- "Acronyms": "Build a word from the first letters of the items."
- "Chunking": "Group the items into small sets of three to five."
- "Storytelling": "Connect the items into one short, vivid story."
- "Keyword Method": "Pair a familiar sound-alike word with each item. Best for short vocabulary lists."

Empty state:
- Title: "No mnemonics yet".
- Text: "Paste some facts and generate to see memory hooks and a retention plan."

Result:
- Heading: "Why <technique> works", or "Why this technique works" when no technique is named.
- Hook note, shown: "Hooks are shown. Test myself hides them so you can recall each one first."
- Hook note, hidden: "Hooks are hidden. Say each hook from memory, then open its card to check."
- Button: "Test myself" (toggles the hooks).
- Plan heading: "Retention plan". Steps: "Mark as done" (checkbox). When all are done: "All reviews done."
- After save: "Test yourself on this set" (link). Before save: "Save the set to test yourself on it later."
- Save button: "Save for revision" (or "Saving…"). Failure: "Could not save this set. Please try again."
- Calendar: label "Plan starts on" (date field). Button "Download calendar (.ics)". Note: "One all-day event per review step. Calendar apps import the file on their own." Before a date: "Pick a start date to download the calendar file." If some steps cannot be placed: "N step(s) have no day or week label, so they are not in the calendar file."

### States

- **Empty**: "No mnemonics yet" with the prompt.
- **Loading**: "Building memory hooks…" on the button and in the busy area.
- **Error (generation)**: the message from the server, for example "The model returned no memory hooks. Try again, or add more detail to your text." The input stays.
- **Error (topic too short)**: "Topic must be at least 5 characters", shown as the field's error message.
- **Error (save)**: "Could not save this set. Please try again."
- **Error (progress save)**: "Could not save your progress. Please try again."
- **Success**: the result appears with the plan and save control.

### Actions

- Example button: fills the form with the example text and technique, then runs it. No extra confirm.
- Create Mnemonics: generates. Disabled while running.
- Test myself: hides or shows the hooks. Nothing is saved.
- Mark as done (plan step): toggles the step's done state. Progress is saved with the set once it exists.
- Save for revision: saves the set and its done steps. Needs an active master subject.
- Download calendar (.ics): downloads a file named `memory-review-<set name>.ics`. Needs a start date.
- Reset: asks to confirm, then clears the form and the result.
- Clear: clears the form and this run's result. The page passes `confirmReset` only to Reset; whether Clear asks first was not traced.

### Data on this page

See [data.md](data.md).

---

## Sub-flow: the saved set

The saved set is shown on [Spaced Revision](../spaced-revision/flow.md) page 3. Its data is in [data.md](data.md).

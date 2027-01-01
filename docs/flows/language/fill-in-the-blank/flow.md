# Fill in the Blank: flow

This file sets out the order of steps a person takes, then the page specification. For the parts of the code, see [architecture.md](architecture.md). For the saved records, see [data.md](data.md).

## Steps

1. **Open the page.** The person goes to `/linguistic/language-tester/fib`, from the Language board, the Linguistic hub, or the address itself. The sign-in check runs first. The Linguistic layout then reads the saved language pair and passes it to the page.
   - Branch: not signed in → sent to the sign-in page.
   - Branch: no pair chosen → the page shows "Choose a language pair before using this tool." with a "Choose a pair" link, and "Start practice" is disabled. Go to step 2 only after a pair is chosen.
2. **Read or change the settings.** The form shows the language pair, then Level, Situation, Questions, and More options (About you, Focus). The Level starts at the level saved on the language profile, and is set again whenever that saved level changes.
   - Branch: the person picks an example instead (At the pharmacy, Booking a hotel room, Shopping for clothes). The example sets the Situation and starts a set at once (step 3).
3. **Start practice.** The form is checked, then the server writes the sentences.
   - Loading: the button shows "Writing sentences…" and a progress box shows the same text with "Stop waiting". The inputs stay on screen.
   - Branch: Stop waiting → the page stops waiting and shows "Stopped waiting. The server may still finish, and nothing new is shown." The server cannot be cancelled, so the set may still be written and is not shown.
   - Branch: the form is invalid, or the server fails → an alert above the button with the message. The inputs are kept.
4. **See the set.** On success the result is saved in the draft. On a desktop the sentences sit on the right of the form. On a phone the page moves to the result page.
   - Branch: on a phone, "View last result" opens the result page again when a set already exists.
5. **Answer each sentence.** Type the missing word in the gap and press Enter, or select Check.
   - Branch: the box is empty → Check is disabled.
   - Branch: the answer matches the correct word → the sentence is marked "Correct" at once. No model call is made.
   - Branch: the answer does not match → the answer is graded by the model. Then one of:
     - "Correct" (status `correct`): the sentence collapses to one line with a "Correct" label and a read-aloud button.
     - "Almost. Fix it and check again." (status `typo`): the sentence stays open, so the person can correct and check again.
     - "Not quite. Try again.": the sentence stays open. The feedback and tip are shown.
     - Grading fails: an alert says "Could not check your answer. It is still here, so try again." The typed answer stays.
   - Branch: a wrong grade for a sentence that has no grade on screen yet → the mistake is saved to learner memory and My Words (see `data.md`). Nothing is shown about this. Checking again without editing does not save it a second time. Editing the answer removes the grade, so a later wrong grade is saved again, and the memory count for that correction goes up.
   - Helpers at any time before the sentence is done: "Show hint" (shows the hint), "First letter" (shows the first letter and the letter count), and "Show answer" (shows the answer and counts the sentence as not correct).
   - Editing the answer clears the grade that was shown for it. Checking again grades the new text.
6. **Finish the set.** When every sentence is done, a summary card appears.
   - Summary: "Every sentence right." when all are correct. Otherwise "Set finished: X of Y right." with the missed sentences, the word filled in.
   - On a phone, "Review all" lists every sentence after the set is finished.
7. **Try again or change the set.**
   - "Retry missed (N)" resets only the sentences that were not correct. Correct ones are kept.
   - "Start over" clears every answer in the set. It asks for no confirmation.
   - "Regenerate" (in the result header) writes a new set. It replaces the old set and its answers.
   - "Reset to defaults" (in the draft controls) restores the form defaults and clears the set. It needs a second tap.
   - "Clear saved draft" (in the draft controls) removes the draft from this browser. It needs a second tap.

## Page 1: Fill in the Blank

### Identity

- **Route**: `/linguistic/language-tester/fib`.
- **Source file**: `webui/src/app/(authenticated)/linguistic/language-tester/fib/page.tsx`.
- **Route group**: `(authenticated)` is a folder-only group. It does not appear in the URL. The real URL is `/linguistic/language-tester/fib`.
- **Server or client**: the route file is a server component. It renders `FibPage` from `webui/src/features/linguistic/language-tester/components/pages/FibPage.tsx`, which is a client component (`"use client"`).

### Purpose

Lets a learner type the missing word in sentences written at their level, and get help with each mistake.

### Layout regions

1. **Page header**: the title, the description, and the draft controls (the save status and the two-tap reset and clear).
2. **Settings form**: the language pair notice, Level, Situation, Questions, More options, the Start practice button, the privacy note, and the example buttons (shown below the large breakpoint when no set exists).
3. **Result panel**: on a desktop, the right-hand column beside the form, with the result header, the stale-pair notice, the sentences, and the summary. On a phone, the second page.
4. **Result header**: the pair, the level, the AI label, and Copy, Download, and Regenerate.
5. **Sentence navigation** (phones only, below the medium breakpoint): one numbered button for each sentence, showing its state.
6. **Sentence list**: one card per sentence. On a phone one card is shown at a time, with Previous and Next buttons in a bar fixed to the bottom of the screen.
7. **Summary card**: shown once every sentence is done.
8. **Progress bar**: the count of correct answers and how many are left, with the Start over button while the set is unfinished.
9. **Empty state**: shown in the result panel until a set exists.

### On-screen text

All strings below were matched in the cited file.

**Header and description** (`FibPage.tsx`, the `TesterLayout` props)

- Title: "Fill in the Blank"
- Description: "Practise recalling words, not just recognising them. Type the missing word and learn from each mistake."

**Form labels and help** (`TesterLayout.tsx`)

- Labels: "Level", "Situation", "Questions", "More options", "About you", "Focus (optional)".
- Placeholder for the custom Situation: "e.g. Returning a broken phone".
- Placeholder for the custom About you: "e.g. A nurse moving to Berlin".
- Placeholder for Focus: "e.g. past tense, polite requests".
- Example heading below the form: "Or start with an example:".

**Situation options** (`lib/options.ts`, with "Random" first from `webui/src/lib/random-choice.ts`)

- "Random", "Booking a hotel room", "At the pharmacy", "Ordering food at a café", "A job interview", "Asking for directions", "Shopping for clothes", "A doctor's appointment", "Negotiating a rent".

**About you options** (`lib/options.ts`)

- "Random", "A business traveler", "A nurse", "A curious student", "A tourist in a hurry", "A shop owner", "A new neighbour".

**Level options** (`lib/options.ts`)

- "A1 — Beginner", "A2 — Elementary", "B1 — Intermediate", "B2 — Upper Intermediate", "C1 — Advanced", "C2 — Proficient".

**Buttons and status**

- Start button: "Start practice". While running: "Writing sentences…".
- Privacy note (`FibPage.tsx`): "Your language pair and these settings are sent to the AI model. An answer that is not an exact match is sent too, to be graded."
- Language pair notice, when no pair is chosen (`ToolLanguagePair.tsx`): "Choose a language pair before using this tool." and the link "Choose a pair".
- Language pair notice, when a pair is chosen (`ActiveLanguageNotice.tsx`): "Learning", "your language:", "level", and the button "Change" (its accessible name is "Change language pair").

**Example buttons** (`FibPage.tsx`)

- "At the pharmacy", "Booking a hotel room", "Shopping for clothes".

**Empty state** (`FibPage.tsx`)

- Title: "Your sentences appear here".
- Description when a pair is chosen: "Each sentence has one gap and a short clue about its meaning. Type the missing word and press Enter to check. Ask for a hint or the first letter if you are stuck."
- Description when no pair is chosen: "Choose a language pair first. Then each sentence has one gap to fill in, with a clue about its meaning."

**Loading** (`ExplainerPageShell.tsx`)

- The progress box shows the busy label "Writing sentences…" and the button "Stop waiting".
- After stopping: "Stopped waiting. The server may still finish, and nothing new is shown."
- Screen-reader status: "Result ready", shown when a result is complete.

**Result header** (`TesterParts.tsx` and `ResultActions.tsx`)

- Line: the pair, the level, and "AI-generated, so it can be wrong", separated by " · ".
- Stale pair notice: "This was made for {native} → {target}. Your pair is now {native} → {target}. Use Regenerate for a new set."
- Buttons: "Copy", "Download", "Regenerate". After copying: "Copied" and "Copied to clipboard". If copying fails: "Could not copy. Use Download instead."
- Toolbar label: "Result actions".

**Sentence navigation** (`QuizNav.tsx`)

- Navigation label: "Questions".
- Each button's label: "Question {n}, not answered", "Question {n}, answered", "Question {n}, correct", or "Question {n}, not correct".

**Progress bar and bottom bar** (`FibQuiz.tsx`)

- "{correct} of {total} correct", with ", {n} to go" added while sentences remain.
- Buttons: "Start over", "Previous sentence" (label only, with an arrow icon), "Next sentence", "Back to the first", "Review all".

**Sentence card** (`FibQuiz.tsx`)

- Input placeholder: "Missing word…". Accessible name: "Missing word in sentence {n}".
- Buttons: "Check", "Checking…", "Show hint", "First letter", "Show answer".
- Hint line: "Hint: {hint}".
- First-letter line: "First letter: {letter hint} ({count} letters)".
- Answer line after "Show answer": "Answer: {word}".
- Grade heading: "Correct", "Almost. Fix it and check again.", or "Not quite. Try again.". Tip line: "Tip: {tip}".
- Error alert: "Could not check your answer. It is still here, so try again."
- Correct sentence: the label "Correct".
- Read-aloud button: "Listen" (its accessible name is "Read sentence {n} aloud" when idle, and "Stop reading sentence {n}" while playing, from `webui/src/features/voice/components/ListenButton.tsx`). The visible text changes to "Stop" while playing.

**Summary card** (`FibQuiz.tsx`)

- Headline: "Every sentence right." or "Set finished: {correct} of {total} right.".
- Missed list heading: "Not right yet, with the word filled in:".
- Buttons: "Retry missed ({n})", "Start over".

**Error messages from the server** (`actions/fib.ts`, `lib/generate.ts`, `hooks/useTester.ts` and `useToolRequest.ts`)

- "Check the form and try again." (generation input is invalid).
- "Enter an answer of 500 characters or fewer." (grading input is invalid).
- "Something went wrong. Please try again." (an unexpected error, shown in the generation alert).
- "Choose a language pair on the Linguistic page before using this tool." (no pair chosen, from `profiles-store.ts`).

**Form validation messages** (`types/index.ts`)

- "Enter a situation, or pick Random".
- "Enter something about you, or pick Random".
- "Use 500 characters or fewer" (Situation or About you too long).
- "Use 1000 characters or fewer" (Focus too long).

### States

- **Empty**: the title "Your sentences appear here", the description above, and the three example buttons. The example buttons are disabled while a set is being written, or while no pair is chosen.
- **Loading**: the button reads "Writing sentences…" and the progress box shows it with "Stop waiting". The form stays visible, and focus moves to the progress box. Pressing "Stop waiting" shows the stopped notice and discards the result when it arrives.
- **Error**: the alert shows the message. The inputs are kept. If a set already exists, it stays on screen, because the failed request does not replace it.
- **Success**: the result header, the sentence list, and the next actions (Copy, Download, Regenerate). On a phone the page moves to the result page. When every sentence is answered, the summary card and its actions appear.
- **Stale set**: when the saved pair has changed since the set was written, the stale-pair notice appears above the sentences. The set still works. The notice asks for Regenerate.

### Actions

- **Start practice**: validates the form, calls the server to write sentences, and saves the result. No confirmation. Undo is not offered, but Regenerate and Start over replace the set.
- **Stop waiting**: stops showing the running request. The server is not cancelled. No data is lost because nothing new is saved.
- **Example buttons**: set the Situation to the example and start a set at once. No confirmation.
- **Check** or Enter: marks an exact answer correct, or asks the model for a grade. Saves a mistake on the first wrong grade. No confirmation, and a grade can be replaced by checking again.
- **Show hint**, **First letter**: show the clue for the sentence. No undo needed; they only reveal text.
- **Show answer**: shows the correct word and counts the sentence as not correct. No confirmation and no undo for that sentence; "Start over" is the only way back.
- **Read-aloud (Listen)**: reads the filled-in sentence aloud, or stops reading.
- **Previous and Next sentence**, and the numbered buttons (phones): move the single visible card. No data changes.
- **Review all** (phones, after finishing): shows every sentence. No data changes.
- **Retry missed (N)**: resets only the sentences that were not correct. No confirmation.
- **Start over** (progress bar and summary): clears every answer in the set. No confirmation and no undo. This is a gap against the project rule for destructive actions (see `design.md`).
- **Copy**: copies the set and its answer key as Markdown. Nothing is changed.
- **Download**: downloads the same Markdown as `fill-in-the-blank`. Nothing is changed.
- **Regenerate**: writes a new set, which replaces the current one and its answers. No confirmation.
- **Change settings** (phones, result page): returns to the form. No data changes.
- **Reset to defaults** (draft controls): first tap asks to tap again; the second tap restores the form defaults and clears the set. The two-tap pattern is used.
- **Clear saved draft** (draft controls): first tap asks to tap again; the second tap removes the draft from this browser and clears the set. The two-tap pattern is used.
- **Change** (language pair notice): opens the language profile page. Leaves this page.
- **Choose a pair** (when no pair is chosen): opens the Linguistic page. Leaves this page.

### Data on this page

See [data.md](data.md) for the draft, the learner memory record, and the My Words record, with every field.

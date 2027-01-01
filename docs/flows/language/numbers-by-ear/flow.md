# Numbers by Ear: flow

Numbered steps for a learner, then the page specification. This app has one page.

## Steps

1. **Open the page** at `/linguistic/numbers`.
   - **Branch: no language pair chosen.** The page shows the pair prompt and hides the drill and the reference (see Page spec, region 2).
   - **Branch: pair chosen, but no speech tag for the target language.** The page shows the alert "Listening drills are not available for {target} yet. The reference beside this still works." The reference still appears.
   - **Branch: pair chosen and the language has a speech tag.** Continue to step 2.
2. **Choose what to practise** with one of five mode buttons. The default is **Numbers**. Choosing another mode resets the drill to its start card.
   - **Branch: a round is in progress.** Changing the mode or the pair discards the round. Nothing is saved for the unfinished round.
3. **Read the start card.** Press **Hear the example** to hear the sample, then **Start listening**.
   - **Branch: this browser has no voice for the language.** The drill is replaced by an alert. The learner cannot start a round. The reference still works.
   - **Branch: the browser reports no voices yet.** The drill still runs. A note "No sound? Your device may not have a {language} voice." appears under the question controls.
4. **Answer question 1 of 5.** The browser speaks the value. Use **Play again** to hear it again or **Slower** for a slower speech. Type the answer and press **Check**.
   - **Branch: the answer is not complete.** **Check** is disabled and the text "Type your answer to check it." shows.
   - **Branch: the answer is right.** The result reads "Right." with the written form.
   - **Branch: the answer is wrong.** The result reads "Not quite." with the written form and "You typed {what you typed}." The browser speaks the right answer slowly. The mistake is saved to learner memory.
5. **Go to the next question.** Press **Next** (focused automatically). Repeat step 4 until question 5.
6. **Finish the round.** After question 5 is checked, the round result appears: "You got {n} of 5 right." The round is saved once as practice. Then:
   - **Review the {n} you missed** (collapsed). Open it to see each missed answer, what the learner typed, and a **Hear** button.
   - **Another round** starts a new round at step 3 (the start card is not shown again; the round starts at question 1).
7. **Optional: the reference.** Press **Show the reference** in the right-hand panel.
   - **Branch: a reference was saved before.** The saved copy appears. No model call is made.
   - **Branch: no saved copy.** The button shows "Writing…" while the model works, then the sections appear. The first section is open.
   - **Branch: failure.** An alert shows the message. Any reference already on screen stays.
   - **Regenerate** asks the model again and replaces the saved copy.

## Page spec: Numbers and Time

**Identity**

- **Route**: `/linguistic/numbers`.
- **Source file**: `webui/src/app/(authenticated)/linguistic/numbers/page.tsx`. The route renders `NumbersPage` from `webui/src/features/linguistic/numbers/components/NumbersPage.tsx`.
- **Route group folder**: `(authenticated)`. Its real URL is `/linguistic/numbers` (the group does not appear in the address).
- **Components**: the route file is a server component. `NumbersPage` is a client component (`"use client"`). The drill, the reference and the voice hook are client components too. The reference action is a server action.

**Purpose**

- Let the learner practise hearing and typing prices, times, dates, phone numbers and numbers in the target language.

**Layout regions**

1. Page header: the title and the one-line intro.
2. Language pair bar (from `ToolLanguagePair`): shows the pair in use with a link to change it, or the "choose first" prompt when no pair is chosen.
3. Practice column (left on desktop): the mode buttons, then the drill or the voice alert.
4. Reference column (right on desktop, stacked under the practice column on smaller screens): the "How to say numbers" panel.

**On-screen text**

Region 1 (header), `NumbersPage.tsx` lines 27 and 28:

- Title: "Numbers and Time"
- Intro: "Hear it, type what you heard. The range grows with your level."

Region 2 (language pair bar), `ToolLanguagePair.tsx` lines 19 and 21, shown only when no pair is chosen:

- "Choose a language pair before using this tool."
- Button link: "Choose a pair" (goes to `/linguistic`)

Region 3 (mode buttons), `NumbersPage.tsx` lines 15 and 34:

- Group label (not visible, for screen readers): "What to practise"
- Buttons, in order: "Numbers", "Prices", "Time", "Dates", "Phone numbers"

Region 3 alert, `NumbersPage.tsx` line 45, shown when the language has no speech tag:

- "Listening drills are not available for {target} yet. The reference beside this still works."

Region 3 alert, `NumberDrill.tsx` lines 71 and 72, shown when this browser has no voice for the language:

- "This browser has no {language} voice, so the listening drill cannot run. Add a {language} voice in your device's speech or language settings, then reload, or try another browser."

Region 3 start card, `NumberDrill.tsx` lines 82, 86, 88, 90 and 92:

- "Five questions. Your browser reads a {language} number aloud, and you type what you heard."
- Button: "Hear the example" (the screen-reader name is "Hear the example: " followed by the sample as it is spoken, for example "42")
- "Then type {the example answer}." The example answer is "42", "350", "15:30", "the month and the day" or "5550134", depending on mode.
- "Read by your browser's voice. Nothing is sent to an AI model."
- Button: "Start listening"

Region 3 question card, `NumberDrill.tsx` lines 129, 130, 143, 145 and 147:

- "Question {n} of 5" and "{n} right so far"
- Progress strip label (screen readers): "Round progress". Each step reads "Question {n}: right", "Question {n}: not right", "Question {n}: this question" or "Question {n}: not asked yet" (the words come from `STEP_LABEL`, lines 30).
- Buttons: "Play again" and "Slower"
- Note when voice is unknown: "No sound? Your device may not have a {language} voice."

Region 3 answer form, `NumberDrill.tsx` lines 17 to 23, 155, 160, 162, 166, 171 and 172:

- Hints by mode:
  - Numbers: "Type the number in digits, for example 42."
  - Prices: "Type the amount in digits, for example 350."
  - Time: "Type the time, for example 15:30 or 3:30 pm."
  - Dates: "Choose the month and type the day."
  - Phone numbers: "Type all the digits you hear."
- Date fields: the month list starts with "Month" and holds the month names; the day box is "Day" and the year box is "Year" (shown from B1 up).
- Text answer field: labelled "What you heard" for screen readers.
- Button: "Check"
- Note under the button when it is disabled: "Type your answer to check it."

Region 3 result, `NumberDrill.tsx` lines 181 to 199 and 210:

- "Right." or "Not quite.", then "It was {the right answer}"
- On a miss: "You typed {what you typed}." In the review list, an empty answer shows as "You typed nothing" (`NumberDrill.tsx` line 199).
- Button: "Next" (after questions 1 to 4)
- "You got {n} of 5 right."
- Collapsed list heading: "Review the {n} you missed"
- Each review row has a "Hear" button (screen-reader name "Hear {the right answer}")
- Button: "Another round"

Region 4 (reference), `Reference.tsx` lines 31, 32, 34, 36, 38 and 40:

- Section label (screen readers): "How to say numbers in {language}"
- Heading: "How to say numbers in {language}"
- Text before the first load: "Optional AI help. Your language pair, level and goal are sent to the model."
- Text after a load: "AI-generated and saved. Check anything that looks odd."
- Buttons: "Show the reference" (first load), "Regenerate" (after a load), "Writing…" (while the model works)
- Error text: "Could not reach the server. Try again." when the request itself fails. Other errors show the text from the server (see `README.md`, Open questions).
- Each section is a collapsible panel. Its examples show the written digits, the words, and the romanised reading when there is one. Each example has a **Listen** button (screen-reader name "Read {digits} aloud", and "Stop reading {digits}" while it plays).

**States**

- **Empty**
  - Region 3 shows the start card with the real example (the number 42 in Numbers mode, for instance).
  - Region 4 shows the intro text and the "Show the reference" button. No sections are shown.
- **Loading**
  - Region 4: the button reads "Writing…" and is disabled. The spinner turns only when the learner has not asked for reduced motion (`motion-safe:animate-spin`). The step is not named beyond "Writing…".
  - The learner's input is not on this panel, so nothing is kept.
  - The drill has no loading state: each value is made in the browser at once.
- **Error**
  - Region 3 (voice): the alert from step 3 replaces the drill. Nothing the learner typed is lost, because there was no round yet.
  - Region 3 (saves): saves run in the background. A failed save is not shown to the learner.
  - Region 4: the message appears in an alert. Any reference already on screen stays.
- **Success**
  - Region 3: the result, and the next action is **Next** (questions 1 to 4) or the round summary with **Another round** (question 5).
  - Region 4: the sections, and **Regenerate**. The reference offers no copy, download or save action (see `design.md`, exceptions).

**Actions**

- **Mode button** (Numbers, Prices, Time, Dates, Phone numbers): sets the mode. Resets the drill. Undo: none. Nothing is saved.
- **Hear the example**: plays the sample. Nothing is saved.
- **Start listening**: begins round 1. Clears the current round's results. Nothing is saved yet.
- **Play again**: plays the current question at normal speed.
- **Slower**: plays the current question at a slower speed.
- **Check**: marks the answer and records the result for the round. A miss is saved to learner memory and its right answer is spoken slowly. Question 5 also saves one round of practice. Undo: none; a checked answer is final.
- **Next**: asks the next question.
- **Review the {n} you missed** (collapsed): shows the missed answers. Nothing is saved.
- **Hear** (in the review list): plays that right answer slowly. Nothing is saved.
- **Another round**: starts a new round. The finished round stays in learner memory and the activity log.
- **Choose a pair** (link): goes to `/linguistic` to change the pair.
- **Show the reference** / **Regenerate**: asks the server for the reference. Regenerate replaces the saved copy. The call counts against the learner's per-minute AI request limit (see `architecture.md`).
- **Listen** (on each reference example; shows "Stop" while it plays): reads the example aloud. It uses the browser voice, or the learner's speech setup if on.

**Data on this page**

- The stored records this page reads or writes are listed in `data.md`: the language pair (read), the saved reference (read and written), learner memory for mistakes and practice (written), and the activity log entry (written).

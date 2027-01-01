# Overheard: flow

## Steps in order

1. The learner opens `/linguistic/overheard` (see the page spec below).
   - If no language pair is chosen: the pair bar says "Choose a language pair before using this tool." with a "Choose a pair" link, and "Start listening" is disabled. Go to the Language hub to choose a pair.
   - If a pair is chosen: the form shows the place chips, with "Any place" selected, and the "Start listening" button.
2. The learner picks a place chip, or keeps "Any place".
3. The learner presses "Start listening".
   - The form stays on screen. A progress box shows "Preparing something to overhear…" with a "Stop waiting" button.
   - Stop waiting: the result is ignored on screen and the notice "Stopped waiting. The server may still finish, and nothing new is shown." appears. The server work is not cancelled.
4. The scene arrives.
   - On a desktop, the scene appears on the right. Its lines and translation are hidden.
   - On a phone, the learner moves to the result page. If the run failed, the learner stays on the form with the error above the button.
5. The learner listens with "Play" or "Play slowly". The words still stay hidden.
6. The learner picks one option.
   - The pick is marked right or wrong. The question shows "Correct." or "Not quite. The correct answer is marked."
   - The scene lines, the key phrase, its meaning and explanation appear.
   - Practice is recorded. A wrong pick also records a mistake and adds the key phrase to My Words. A failed save shows "Your progress could not be saved."
7. The learner can press "Save word" to add the key phrase to My Words (the button then reads "Saved").
8. The learner can press "Hear another" to start a new scene with the same place and pair. The visit tally ("This visit: N of M questions right.") stays on screen.

Branches

- **Stop waiting**: see step 3.
- **Run fails**: the error shows above the button. On a phone the learner stays on the form page.
- **Pair changed after a scene**: the saved scene is not shown, because its language does not match the current pair. The form shows "Start listening" again.
- **Page refreshed**: the form and the last scene come back from this browser's storage. The chosen answer does not. The question can be answered again (see the README open questions).
- **No place picked**: "Any place" is the default, so a scene is always made.

## Page: Overheard

### Identity

- **Route**: `/linguistic/overheard`.
- **Source**: `webui/src/app/(authenticated)/linguistic/overheard/page.tsx`, which renders `OverheardPage` from `webui/src/features/linguistic/overheard/components/OverheardPage.tsx`.
- **Route group**: `(authenticated)`, which does not appear in the URL.
- **Components**: the route page is a server component. `OverheardPage` is a client component (`"use client"`).

### Purpose

Listen to a short spoken scene in the target language and decide what to do.

### Layout regions

1. Page header (from the shared explainer shell): the title, the description, and a "Read more" toggle that appears on phones only when the description is cut off.
2. Form column (left on a desktop, first page on a phone):
   1. Language pair bar.
   2. Place chips.
   3. Submit row: the "Start listening" button, any error alert, and the note.
   4. Example card (phones only, and only before the first scene).
3. Result column (right on a desktop, second page on a phone):
   1. "Back" button on phones ("Change place").
   2. Progress box (while a run works).
   3. Visit tally line and scene line.
   4. Listen card: listen buttons and the question with its options.
   5. "What was said" card (after an answer).
   6. "Hear another" button (after an answer).
   7. Footer note about AI-generated practice.
   8. Example card (desktop only, before the first scene).

### On-screen text

Header (explainer shell)

- Source: `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx`.
- Title: "Overheard" (from `OverheardPage.tsx` line 58).
- Description: "Listen to an announcement or shop talk and decide what to do." (`OverheardPage.tsx` line 59).
- "Read more" and "Show less" (shell, phones only, when the description is cut off).
- "View last result" (shell default, phones only, when a result exists and the form page is shown).
- "Change place" (`OverheardPage.tsx` line 64; the phone button to return to the form).
- "Result ready" (hidden for screen readers when a result is available).

Language pair bar

- Source: `webui/src/features/linguistic/language-profiles/components/ToolLanguagePair.tsx`.
- "Choose a language pair before using this tool." and the link "Choose a pair" (only when no pair is chosen).

Place chips

- Source: `webui/src/features/linguistic/overheard/components/OverheardPage.tsx` (line 72, the legend) and `webui/src/features/linguistic/shared/places.ts` (the place titles).
- Legend: "Where are you?"
- Chips in this order: "Any place", "Meeting people", "At home", "Street and directions", "Bus and train", "Café and restaurant", "Shop and market", "Doctor and pharmacy", "At work", "Bank and post office", "Phone and messages", "Renting and neighbours", "Emergencies".

Submit row

- Source: `webui/src/features/learning/explainer/components/FormActions.tsx` and `OverheardPage.tsx` (lines 79–81).
- Button: "Start listening" (no scene yet), "Hear another" (a scene exists), "Preparing…" (while working).
- Note: "The place, your language pair, level and goal are sent to an AI model."

Example card (before the first scene)

- Source: `OverheardPage.tsx` lines 46–54.
- Heading: "Nothing to hear yet".
- Text: "Press Start listening. You hear a short scene, then choose what to do. For example:"
- Example quote: "“Attention please. The 14:20 to Leeds now leaves from platform 6, not platform 4.”"
- Example question: "Question: where should you go? (Written by hand in English, not by AI.)"

Progress and stop

- Source: `ExplainerPageShell.tsx` and `OverheardPage.tsx` line 61.
- "Preparing something to overhear…" (the busy label).
- Button: "Stop waiting".
- Notice: "Stopped waiting. The server may still finish, and nothing new is shown."

Listen card

- Source: `OverheardPlayer.tsx` (lines 70–77).
- "Listen first".
- "The words appear after you answer."
- Buttons: "Play" and "Play slowly". Their screen-reader names are built from the caption, for example "Play: read what you overheard aloud" (`webui/src/features/voice/components/ListenButton.tsx` line 44). While playing, the button reads "Stop".

Question and options

- Source: `ChoiceQuestion.tsx`.
- The question and each option are shown as written by the model.
- Screen-reader text on the marked options: "(correct answer)" and "(your answer, not correct)".
- Result line after an answer: "Correct." or "Not quite. The correct answer is marked." (`ChoiceQuestion.tsx` line 46).

After an answer

- Source: `OverheardPlayer.tsx` (lines 81–122).
- Heading: "What was said".
- Key phrase label: "The phrase that gave the answer" (right answer) or "The phrase you needed" (wrong answer).
- Button: "Save word" (then "Saving…" while saving, then "Saved" as a link to My Words).
- Footer: "AI-generated practice. It is not a real announcement."

Tally and scene line

- Source: `OverheardPlayer.tsx` lines 61–64, and `webui/src/features/linguistic/overheard/lib/tally.ts`.
- "Scene: " followed by the place title. If the place id is unknown, the text is "Somewhere else".
- Tally after the first answer: "This visit: N of M question right." or "This visit: N of M questions right." (in the code, "question" is used when M is 1, and "questions" otherwise).

Errors and toasts

- "Your progress could not be saved." (toast, when saving the practice or mistake fails).
- "Could not reach the server. Try saving again." (Save word, when the request fails).
- Form error (shown in an alert above the button): the message from the server. Possible values are "Something went wrong. Please try again." (unexpected failures), "The model wrote an unusable question. Please try again." (`webui/src/features/linguistic/overheard/lib/choice.ts`), and other readable messages passed through from the engine.

### States

- **Empty (no scene yet)**: the example card (see On-screen text). On a desktop it is on the right; on a phone it is on the form page.
- **Loading**: the progress box "Preparing something to overhear…" with "Stop waiting". The form stays on screen, and its button reads "Preparing…". The input is kept.
- **Error**: the message appears in an alert above the "Start listening" button (or "Hear another"). The input is kept, and the draft is saved.
- **Stopped**: the notice "Stopped waiting. The server may still finish, and nothing new is shown." The previous scene, if any, stays.
- **Answered**: the correct option is marked with a check, a wrong pick with a cross. The words, key phrase, and explanation appear. "Hear another" and "Save word" are offered.
- **Success (scene ready, no answer yet)**: the scene with "Listen first" and the two listen buttons, and the question with its options.

### Actions

- **Start listening / Hear another** (submit): runs the generate action with the chosen place. No confirm: nothing is deleted, and the previous scene stays until a new one arrives.
- **Place chip**: sets the place setting for the next run. Disabled while a run is in progress.
- **Stop waiting**: stops showing the run's result. The server work is not cancelled.
- **Play / Play slowly**: reads the scene aloud (at speed 1 and 0.65). Press again to stop.
- **Option buttons**: one pick per question. After a pick, the other options are disabled.
- **Save word**: adds the key phrase to My Words.
- **Hear another** (after an answer, at the end of the result): same as the form button.
- **Change place** and **View last result** (phones only): move between the form page and the result page.
- **Choose a pair**: a link to the Language hub.

Destructive actions: none. Nothing on this page deletes data.

### Data on this page

See [data.md](data.md) for the draft, the saved result, learner memory, and My Words records.

# Language Quiz: flow

This file lists the pages in order, the steps and branches from opening the page to the end of a test, and a spec for each page. Field definitions are in `data.md`.

## Pages in order

1. **Multiple-choice test**: `/linguistic/language-tester`. The only page with content in this app.
2. **Roleplay redirect**: `/linguistic/language-tester/roleplay`. Redirects straight to `/linguistic/roleplay`.

The fill-in-the-blank and translation-challenge routes are separate apps (see `README.md`).

## Journey on page 1

1. **Open the page.** The route is `/linguistic/language-tester`. The header shows "Multiple-Choice Test" and the description. The form shows the language pair bar, then the fields.
   - Branch: no pair chosen. The pair bar shows "Choose a language pair before using this tool." with a "Choose a pair" link. "Start test" is disabled, and so are the example buttons.
   - Branch: a pair is chosen. The bar shows the pair, level, and a "Change" link.
   - Branch: a saved draft exists. After the page mounts, the saved form and the last test are restored.
   - Branch: a level is saved in the profile. The Level field is set to it on first load, and again each time the saved level changes. A level picked by hand stays until the saved level changes.
2. **Set the form.** Level, Situation, Questions (1 to 10), and under "More options": About you and Focus. Each change is saved to the draft about 300 ms later.
   - Branch: a value is invalid. The field shows an error, and the "More options" group opens itself if the error is inside it.
   - Branch: the draft contains a saved "About you" or "Focus" value. The group opens itself after the draft loads.
3. **Start the test.** Press "Start test", or one of the example buttons ("Ordering food at a café", "Asking for directions", "A job interview"). An example button sets the Situation and starts at once.
   - The server reads the saved pair, creates a seed, and asks the model for the test.
   - Branch: "Random" is selected for Situation or About you. The server tells the model to choose a realistic everyday situation or a plausible person.
4. **Wait for the result.** The button changes to "Writing your questions…". A status box above the form shows the same text and a "Stop waiting" button.
   - Branch: the learner presses "Stop waiting". The box shows "Stopped waiting. The server may still finish, and nothing new is shown." The current test stays. A result that arrives later is dropped.
   - Phone: the page stays on the form page while the test is written, and focus moves to the status box.
5. **Result ready.** On success the test replaces any earlier test. The header shows the pair, the level, and "AI-generated, so it can be wrong", with Copy, Download, and Regenerate. The title and "Why these fit your level" are shown, then the questions.
   - Phone: the page moves to the result page, and focus moves to it.
   - Branch: the run failed. The error appears in an alert above "Start test". The form values are kept, and the page stays on the form.
6. **Answer the questions.** Choose one option per question. Arrow keys move between options. On small screens one question is shown at a time, with numbered buttons, "Previous question", and "Next question" (or "Go to unanswered" on the last question).
   - Branch: the learner changes their mind before checking. The new choice replaces the old one.
7. **Check the answers.** "Check answers" is enabled only when every question has an answer. Checking saves the answers, writes the mistakes to memory and My Words (only when the test's target language matches the saved pair), and saves the score to Past scores.
   - The answers are locked until "Retry missed" or "Start over".
   - The summary shows "Score: X / Y". Each question shows "Correct" or "Not quite — the answer is X." with its explanation.
   - Branch, score under 80%: the next-step box says to read the explanations for the questions missed and retry them.
   - Branch, score at or above 80% and a higher level exists: the box suggests the next level and offers "Try {level} next".
   - Branch, score at or above 80% at the top level C2: the box says to keep going or try a new situation.
8. **After checking, choose what next.**
   - "Retry missed (n)": keeps the correct answers selected, clears the wrong ones, and unlocks the test. The correct answers can still be changed.
   - "Start over": clears every answer on the same questions.
   - "Regenerate" in the header: writes a new test with the same form values. It replaces the current test. The score of the old test stays in Past scores.
   - "Try {level} next": writes a new test at the next level. It replaces the current test.
9. **Manage the draft.** Reset to defaults sets the form back to its defaults and clears the current test. Clear saved draft removes the draft. It does not touch Past scores.
   - Branch, small screens: both are in one menu behind a button labelled "Draft options." with the save status.
   - Branch, large screens: icon buttons, with "Reset form to defaults" and "Clear saved draft".
   - Branch, Clear saved draft: the first tap changes the label to "Tap again to clear". A second tap within 4 seconds clears the draft. Otherwise the confirm resets.
10. **Past scores.** Below the result, a collapsed list of the last 10 tests in this browser: level, score, percent bar, and date. "Clear scores" needs a second tap ("Tap again to clear all scores").
11. **Copy or download.** Copy puts the test and its answer key on the clipboard as Markdown, then shows "Copied". If the clipboard is blocked, "Could not copy. Use Download instead." appears. Download saves `multiple-choice-test.md`.

---

## Page 1: Multiple-choice test

### Identity

- **Route**: `/linguistic/language-tester`.
- **Source**: `webui/src/app/(authenticated)/linguistic/language-tester/page.tsx` (server page). The route group `(authenticated)` is not part of the URL.
- **Renders**: `LanguageTesterPage` from `webui/src/features/linguistic/language-tester/components/pages/LanguageTesterPage.tsx` (client component, `"use client"`).
- **Browser title**: "Multiple-Choice Test | Linguistic" (metadata, same file). The in-page title is "Multiple-Choice Test" (`SetPageTitle`).

### Purpose

Write a multiple-choice test at the learner's level for their saved language pair, let them answer and check it, and explain each answer.

### Layout regions

1. **Header**: the title, the description, and the draft controls (see `design.md`).
2. **Form column**: the language pair bar, Level, Situation, Questions, "More options" (About you and Focus), the Start button, the privacy note, and on small screens the example buttons.
3. **Result column**: the empty state, or the result panel.
4. **Result panel**: the header row with Copy, Download, and Regenerate; the pair warning when it applies; "Why these fit your level"; the next-step box; the phone question buttons; the questions; the footer with the summary and the buttons.
5. **Past scores**: a collapsed list under the result, or under the empty state when there are scores.

### On-screen text

Header (`LanguageTesterPage.tsx`, lines 143 and 144):

- Title: "Multiple-Choice Test"
- Description: "Check what you know at your level. Answer questions about a real situation, then see why each answer is right."

Draft status (`components/DraftStatus.tsx`, `useSaveInfo`):

- "Saving…" while the draft is saved.
- "Draft saved locally" after a save.
- "Local draft" when nothing is waiting to be saved.
- The small-screen menu is labelled "Draft options." followed by the status text.

Form (`TesterLayout.tsx`):

- Pair bar with a pair: "Learning", "your language:", "level {level}", "Change". The bar is `ActiveLanguageNotice` (`language-profiles/components/ActiveLanguageNotice.tsx`).
- Pair bar without a pair: "Choose a language pair before using this tool." and "Choose a pair" (`language-profiles/components/ToolLanguagePair.tsx`).
- "Level", with options "A1 — Beginner", "A2 — Elementary", "B1 — Intermediate", "B2 — Upper Intermediate", "C1 — Advanced", "C2 — Proficient" (`lib/options.ts`).
- "Situation", with "Random" first and then "Booking a hotel room", "At the pharmacy", "Ordering food at a café", "A job interview", "Asking for directions", "Shopping for clothes", "A doctor's appointment", "Negotiating a rent" (`lib/options.ts`). Custom placeholder: "e.g. Returning a broken phone".
- "Questions" slider, from 1 to 10.
- "More options" group, with "About you" (Random first, then "A business traveler", "A nurse", "A curious student", "A tourist in a hurry", "A shop owner", "A new neighbour"; custom placeholder "e.g. A nurse moving to Berlin") and "Focus (optional)" (placeholder "e.g. past tense, polite requests").
- Start button: "Start test". While running: "Writing your questions…".
- Privacy note: "Your language pair and these settings are sent to the AI model."
- Example buttons (small screens, before the first test): "Or start with an example:" followed by the three examples.

Empty state (`LanguageTesterPage.tsx`, `emptyPanel`):

- Heading: "Your test appears here"
- Text: "Answer every question, check your score, then retry only the ones you missed."
- Sample label: "Example question, in English, to show the format"
- Sample question: "At a café, which sentence asks for the bill politely?"
- Sample options: "Bill, now." (A), "Could I have the bill, please?" (B, marked "Correct"), "Give me the bill." (C), "Where is bill?" (D).
- Sample explanation, after "Why: ": "“Could I have … please?” is polite. “Bill, now.” and “Give me the bill.” sound rude, and “Where is bill?” is not correct English."
- "Or start with an example:" followed by "Ordering food at a café", "Asking for directions", "A job interview".

Result header (`components/TesterParts.tsx`):

- Line: "{native} → {target} · {level} · AI-generated, so it can be wrong" (the parts that exist are joined with " · ").
- Pair warning (when the pair has changed): "This was made for {native} → {target}. Your pair is now {native} → {target}. Use Regenerate for a new set."
- Result actions (`components/ResultActions.tsx`): "Result actions" (toolbar label), "Copy", "Copied", "Download", "Regenerate", "Copied to clipboard", "Could not copy. Use Download instead."

Result panel (`components/quiz/AssessmentQuiz.tsx`):

- Summary line, before checking: "{n} of {total} left to answer." or "All {total} answered. Check when you are ready."
- Summary line, after checking: "Score: {score} / {total}".
- "Why these fit your level" (collapsed detail, above the questions).
- Next-step box, labelled "Next step":
  - Suggested next level: "You got {score} of {total}. {level} might be a good next step." and "This is a suggestion from one short test, not a grade." Button: "Try {level} next".
  - At the top level: "You got {score} of {total}. Keep going at this level, or try a new situation."
  - Below 80%: "You got {score} of {total}. Read the explanations for the {missed} questions you missed, then retry them." ("question" in the singular when one is missed).
- Buttons before checking: "Check answers". On small screens also "Previous question" (icon only, labelled), "Next question", and "Go to unanswered".
- Buttons after checking: "Retry missed ({n})" (only when some answers are wrong) and "Start over".
- Question numbers: "1.", "2.", and so on. Each option is a radio button with its letter A to D.
- After checking, each option carries a hidden label: "Correct answer" or "Your answer, incorrect".
- Feedback after checking, per answered question: "Correct", or "Not quite — the answer is {letter}.", then the explanation.
- Small-screen question buttons, labelled "Questions": "Question {n}, not answered", "Question {n}, answered", "Question {n}, correct", "Question {n}, not correct".

Past scores (`components/quiz/ScoreTrail.tsx`):

- Summary: "Past scores", then "({n} test or tests, last 10)".
- Each row: level, "{score} of {total}", a percent bar, and the date.
- "Clear scores", and after the first tap "Tap again to clear all scores".

Stop state (`ExplainerPageShell.tsx`, line 79):

- "Stopped waiting. The server may still finish, and nothing new is shown."

Errors: see "States" below. Screen reader announcements: "Result ready" is read when a test is ready (hidden text).

### States

- **Empty (no test yet)**: on a large screen (1024px and up) the result column shows the empty panel: the sample question, the example buttons, and the Past scores list if there are scores. The sample question and its answer are fixed text, so the format is clear before the first run. It is in English on purpose, as its label says. Below 1024px that column stays hidden until a test exists. The form then shows the three example buttons under the form, and Past scores is not visible.
- **Loading**: "Start test" becomes "Writing your questions…". A status box shows the same text with "Stop waiting". The form values stay on screen. The Level, Situation, Questions, About you, and Focus fields are disabled while the test is written.
- **Error**: an alert (role "alert") above "Start test" with the message. The form values are kept. Possible messages:
  - "Check the form and try again." (`actions/assessment.ts`, when the input fails the action's own check).
  - Field errors: "Enter a situation, or pick Random", "Enter something about you, or pick Random", "Use 500 characters or fewer", and "Use 1000 characters or fewer" for Focus (`types/index.ts`).
  - "Choose a language pair on the Linguistic page before using this tool." (`language-profiles/lib/profiles-store.ts`).
  - "Add a model profile in Settings > AI, or ask an admin to configure a shared key." (`features/ai/lib/llm.ts`).
  - "You have made many AI requests in a short time. Wait a minute and try again." (`features/ai/lib/llm.ts`).
  - "The AI request failed. Check your model in Settings > AI, then try again." (`features/ai/lib/structured.ts`).
  - "Something went wrong. Please try again." (`lib/generate.ts`, only when the failure is not an Error).
- **Success**: the result panel with the header, the title, the questions, and the footer. The Past scores list appears below it, once there is at least one score. The result moves to the top of the page on small screens.

### Actions

- **Start test**: runs the generate action. Success replaces the current test. Failure keeps the form and shows the message. No confirm.
- **Example buttons** (empty state and form): set the Situation and run the generate action. They are disabled while a run is in progress or when no pair is chosen.
- **Change** (pair bar): opens `/linguistic/language-profiles`.
- **Choose a pair** (pair bar, when no pair): opens `/linguistic`.
- **Stop waiting**: stops waiting on the client. The server may still finish, and its result is dropped.
- **View last result** (small screens, when a test exists): opens the result page.
- **Copy**: copies the test and its answer key as Markdown. No confirm needed.
- **Download**: saves `multiple-choice-test.md`.
- **Regenerate**: writes a new test with the same form values. It replaces the current test. No confirm.
- **Check answers**: saves the answers, writes mistakes and the score. Locks the answers until "Retry missed" or "Start over" is pressed. No confirm.
- **Retry missed (n)**: keeps the correct answers selected (they can still be changed), clears the wrong ones, and unlocks the test.
- **Start over**: clears all answers on the same questions and unlocks the test.
- **Try {level} next**: writes a new test at the next level. It replaces the current test. No confirm.
- **Reset to defaults** (draft menu or icon): sets the form to the defaults, clears the current test, and keeps the draft key. No confirm.
- **Clear saved draft** (draft menu or icon): two taps within 4 seconds. Removes the draft (form and current test). Past scores stay.
- **Clear scores**: two taps within 4 seconds. Removes every Past scores entry.
- **Previous question**, **Next question**, **Go to unanswered**, numbered question buttons (small screens only): move between questions. No data change.
- **Change settings** (small screens, result page): goes back to the form. No data change.

### Data on this page

See `data.md` for the draft, Past scores, learner memory, and My Words. The page reads the saved pair and level, and it writes to all four.

---

## Page 2: Roleplay redirect

### Identity

- **Route**: `/linguistic/language-tester/roleplay`.
- **Source**: `webui/src/app/(authenticated)/linguistic/language-tester/roleplay/page.tsx` (server page, `redirect` from `next/navigation`).
- **Destination**: `/linguistic/roleplay`, the merged roleplay tool (`webui/src/app/(authenticated)/linguistic/roleplay/page.tsx`). That tool is not documented here.

### Purpose

Keep old links working. The code comment says Roleplay Coach was merged into Roleplay Chat, and old links land on the merged tool.

### Layout regions

None. The page never renders.

### On-screen text

None. The learner sees the destination page.

### States

- Always redirects. There is no empty, loading, error, or success state on this page.

### Actions

- None. The redirect happens on the server when the page is requested.

### Data on this page

None.

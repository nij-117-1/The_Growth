# Fill in the Blank: requirements

Each requirement has an ID, a status, a one-line acceptance check, and its source. Status meanings:

- **Built**: the code does it, and the check follows from reading it.
- **Partial**: the code does part of it, and the gap is stated.
- **Not built**: the catalogue or the project asks for it, and the code does not do it.
- **Unknown**: the code is present but was not run, so the result is not confirmed.

Sources are paths relative to the repository root. The app's purpose comes from `docs/APP_CATALOGUE.md`: "Fill in the missing word and get help with mistakes."

## Functional requirements

- **fill-in-the-blank-FR-01**: The person can ask for a set of 1 to 10 sentences at a chosen level.
  - Status: Built.
  - Acceptance: with Questions set to N and a valid form, the result has N questions. The server rejects a set whose length is different.
  - Source: `webui/src/features/linguistic/language-tester/actions/fib.ts` (`fibGenerateAction`); `webui/src/features/linguistic/language-tester/lib/signatures.ts` (`fibSchema`, the length rule); `webui/src/features/linguistic/language-tester/types/index.ts` (`FibFormSchema`).

- **fill-in-the-blank-FR-02**: Each sentence has one gap, written as three or more underscores.
  - Status: Built.
  - Acceptance: a generated sentence without three underscores fails the server check. A sentence with a gap splits into the text before and after it.
  - Source: `webui/src/features/linguistic/language-tester/lib/signatures.ts` (`fibSchema`, the regular expression); `webui/src/features/linguistic/language-tester/lib/fib-progress.ts` (`splitAtBlank`).

- **fill-in-the-blank-FR-03**: The situation and the "About you" choice can be "Random", and the server then chooses.
  - Status: Built.
  - Acceptance: with Random chosen, the model request contains the note that asks it to choose, and the draft keeps the value `random`.
  - Source: `webui/src/features/linguistic/language-tester/actions/fib.ts` (`choiceText`); `webui/src/lib/random-choice.ts`.

- **fill-in-the-blank-FR-04**: The level starts at the level saved on the language profile, and follows a change to that level once.
  - Status: Built.
  - Acceptance: change the saved level, then open the page. The form shows the new level. A different level picked in the form stays until the saved level changes.
  - Source: `webui/src/features/linguistic/language-tester/components/pages/FibPage.tsx` (lines that read `savedLevel` and call `useFollowLevel`); `webui/src/features/linguistic/language-profiles/hooks/useFollowLevel.ts`.

- **fill-in-the-blank-FR-05**: An answer that matches the correct word exactly is marked correct at once, with no model call. Case, surrounding punctuation, and spacing are ignored. Accents count.
  - Status: Built.
  - Acceptance: typing the correct word in a different capital letter is accepted with no request. Typing the word with a different accent is not accepted as exact and is graded by the model.
  - Source: `webui/src/features/linguistic/language-tester/lib/text.ts` (`isExactAnswer`, `normalizeAnswer`); `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx` (`check`).

- **fill-in-the-blank-FR-06**: Any other answer is graded by the model, which returns whether it is correct, a status, feedback, and one improvement tip.
  - Status: Built.
  - Acceptance: a non-exact answer sends one grading request, and the card shows the returned grade with its heading and tip.
  - Source: `webui/src/features/linguistic/language-tester/actions/fib.ts` (`fibEvaluateAction`); `webui/src/features/linguistic/language-tester/lib/signatures.ts` (`EVALUATION_INSTRUCTIONS`, `evaluationSchema`); `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx`.

- **fill-in-the-blank-FR-07**: A typo is never counted as correct.
  - Status: Built.
  - Acceptance: when the model returns the status `typo`, the card says "Almost. Fix it and check again." and the sentence stays open.
  - Source: `webui/src/features/linguistic/language-tester/actions/fib.ts` (the line that sets `is_correct` from `status`); `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx` (the typo heading).

- **fill-in-the-blank-FR-08**: The person can ask for a hint, then the first letter with the letter count, then the answer. Asking for the answer counts the sentence as not correct.
  - Status: Built.
  - Acceptance: "Show hint" adds "Hint: " with the hint text. "First letter" adds "First letter: " with the first letter, the underscores, and the count. "Show answer" adds "Answer: " and the sentence moves to the summary as missed.
  - Source: `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx`; `webui/src/features/linguistic/language-tester/lib/fib-progress.ts` (`letterHint`, `letterCount`, `isCorrectEntry`).

- **fill-in-the-blank-FR-09**: A wrong grade is saved to learner memory and to My Words, so the correction comes back for review.
  - Status: Built.
  - Acceptance: after a wrong grade on a sentence with no grade showing, the file `linguistic-memory.json` gets a mistake with activity `language-tester`, and `linguistic-words.json` gets a word with source `mistake`. Nothing is shown to the person.
  - Source: `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx` (the `remember` call); `webui/src/features/linguistic/language-tester/lib/mistakes.ts` (`fibMistake`); `webui/src/features/linguistic/language-tester/lib/remember.ts`; `webui/src/features/linguistic/memory/store.ts` (`recordMistake`); `webui/src/features/linguistic/words/lib/words.ts` (`addWords`).

- **fill-in-the-blank-FR-10**: The set, the answers, and the grades are kept in this browser, so a refresh keeps them.
  - Status: Built.
  - Acceptance: answer two sentences, reload the page. The same set and answers appear.
  - Source: `webui/src/features/linguistic/language-tester/components/pages/FibPage.tsx` (`storageKey`); `webui/src/features/linguistic/language-tester/hooks/useTester.ts`; `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`.
  - Limit: the draft is per browser, not per account (see [README.md](README.md)).

- **fill-in-the-blank-FR-11**: A correct sentence collapses to one line with its filled-in text and a read-aloud button.
  - Status: Built.
  - Acceptance: a correct sentence shows the number, the filled-in sentence, the label "Correct", and the read-aloud button in one row.
  - Source: `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx` (the branch for a correct, done sentence).

- **fill-in-the-blank-FR-12**: When every sentence is done, a summary shows the result and the missed sentences with the word filled in.
  - Status: Built.
  - Acceptance: the summary reads "Every sentence right." when all are correct, or "Set finished: X of Y right." otherwise, and lists each missed sentence with its correct word in bold.
  - Source: `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx` (`FibSummaryCard`); `webui/src/features/linguistic/language-tester/lib/fib-progress.ts` (`summarise`).

- **fill-in-the-blank-FR-13**: The person can retry only the missed sentences, keeping the correct ones, or start the set over.
  - Status: Built.
  - Acceptance: "Retry missed (N)" resets the N sentences that were not correct and keeps the others. "Start over" clears all answers.
  - Source: `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx` (`restart`).

- **fill-in-the-blank-FR-14**: The set can be copied, downloaded, or regenerated.
  - Status: Built.
  - Acceptance: Copy puts the sentences and an answer key in Markdown on the clipboard. Download saves a Markdown file named `fill-in-the-blank.md`. Regenerate writes a new set and replaces the current one.
  - Source: `webui/src/features/linguistic/language-tester/components/TesterParts.tsx` (`ResultHeader`); `webui/src/features/learning/explainer/components/ResultActions.tsx`; `webui/src/features/linguistic/language-tester/lib/export.ts` (`fibMarkdown`).

- **fill-in-the-blank-FR-15**: A warning appears when the language pair has changed since the set was made.
  - Status: Built.
  - Acceptance: change the pair after generating a set. The stale-pair notice appears above the sentences and names both pairs.
  - Source: `webui/src/features/linguistic/language-tester/components/TesterParts.tsx` (`ResultHeader`).

- **fill-in-the-blank-FR-16**: Each sentence can be read aloud, with the filled-in text.
  - Status: Unknown. The button is rendered, but reading aloud was not run.
  - Acceptance: press Listen on a sentence. The filled-in sentence is read aloud. Press again to stop.
  - Source: `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx` (`ListenButton`); `webui/src/features/voice/components/ListenButton.tsx`.

- **fill-in-the-blank-FR-17**: The answer box can take dictated speech.
  - Status: Unknown. The field is a `VoiceInput`, but its behaviour was not read or run.
  - Acceptance: dictating into the answer box fills the answer. Not run.
  - Source: `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx` (`VoiceInput`); `webui/src/features/voice/`.

- **fill-in-the-blank-FR-18**: A running generation can be stopped from the page.
  - Status: Built.
  - Acceptance: press "Stop waiting". The stopped notice appears, and a result that arrives later is not shown.
  - Source: `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx` (`onStop`); `webui/src/features/learning/explainer/hooks/useToolRequest.ts` (`cancel`).
  - Limit: the server work cannot be cancelled, so it may still finish.

- **fill-in-the-blank-FR-19**: The form says what data goes to the model.
  - Status: Partial. The note names the pair, the settings, and the typed answers. It does not name the learner's goal or the saved level, which are also sent.
  - Acceptance: the note is shown under the form before a set is made. Adding the goal and the level to the note would make it complete.
  - Source: `webui/src/features/linguistic/language-tester/components/pages/FibPage.tsx` (`privacyNote`); `webui/src/features/linguistic/language-tester/actions/fib.ts` (the sections sent, including "Learner's goal"); `webui/src/features/linguistic/language-tester/actions/fib.ts` (grading sends "Learner's CEFR level").

- **fill-in-the-blank-FR-20**: Each set is labelled as AI-generated.
  - Status: Built.
  - Acceptance: the result header shows "AI-generated, so it can be wrong".
  - Source: `webui/src/features/linguistic/language-tester/components/TesterParts.tsx` (`ResultHeader`).

- **fill-in-the-blank-FR-21**: A language pair must be chosen before a set is made.
  - Status: Built.
  - Acceptance: with no pair chosen, Start practice is disabled and the notice "Choose a language pair before using this tool." shows a link to choose one. A direct call to the server returns "Choose a language pair on the Linguistic page before using this tool."
  - Source: `webui/src/features/linguistic/language-tester/components/TesterLayout.tsx` (`disabled={!pairChosen}`); `webui/src/features/linguistic/language-profiles/components/ToolLanguagePair.tsx`; `webui/src/features/linguistic/language-profiles/lib/profiles-store.ts` (`getChosenLanguagePairForCurrentUser`).

- **fill-in-the-blank-FR-22**: The form checks each field and shows a message.
  - Status: Built.
  - Acceptance: an empty Situation shows "Enter a situation, or pick Random". A Focus text longer than 1000 characters shows "Use 1000 characters or fewer".
  - Source: `webui/src/features/linguistic/language-tester/types/index.ts` (`shortText`, `focusText`).

- **fill-in-the-blank-FR-23**: The page is reached from the Language board and from the Linguistic hub.
  - Status: Built.
  - Acceptance: the Language board lists the Fill in the Blank path in the Check group, and the Linguistic hub lists its tile in the Check yourself section.
  - Source: `webui/src/features/navigation/lib/app-categories.ts` (the Language group); `webui/src/features/linguistic/lib/language-tester-tools.ts`; `webui/src/features/linguistic/lib/linguistic-sections.ts`.

- **fill-in-the-blank-FR-24**: The page requires a signed-in user, and owner data is taken from the session.
  - Status: Built.
  - Acceptance: a request without a good session goes to sign-in. Saved mistakes and words go to the folder of the signed-in user, whatever the browser sends.
  - Source: `webui/src/app/(authenticated)/layout.tsx`; `webui/src/features/identity/lib/auth-guard.ts`; `webui/src/features/linguistic/memory/store.ts`; `webui/src/features/linguistic/words/lib/words-store.ts`.

## Not built

- None. The catalogue purpose, "fill in the missing word and get help with mistakes", is covered by FR-05 to FR-09 and FR-08.

## Non-functional needs

- **fill-in-the-blank-NFR-01 (accessibility)**: Every control can be reached by keyboard and has a visible focus ring. Icon-only buttons have a name. Errors use `role="alert"`, progress uses `role="status"`, and the spinner and alert animation respect reduced motion. Phone targets are 44 px.
  - Status: Built in the code. Keyboard and screen-reader use were not run.
  - Acceptance: tab through a set with a keyboard. Each control gets a focus ring. Check with a screen reader.
  - Source: `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx`; `webui/src/features/linguistic/language-tester/components/quiz/QuizNav.tsx`; `webui/src/features/learning/explainer/components/FormActions.tsx`.

- **fill-in-the-blank-NFR-02 (language)**: The interface text is in English. Sentences are written in the target language. Hints, explanations, and tips are written in the native language, with the text direction set to auto.
  - Status: Built.
  - Acceptance: a set in a right-to-left language shows the sentence and answer in the right direction. Not run.
  - Source: `webui/src/features/linguistic/language-tester/lib/signatures.ts` (`FIB_INSTRUCTIONS`, `EVALUATION_INSTRUCTIONS`); `webui/src/features/linguistic/language-tester/components/quiz/FibQuiz.tsx` (`dir="auto"`).

- **fill-in-the-blank-NFR-03 (retention)**: Saved mistakes are capped at 200 and saved words at 2000. No deletion is offered on this page. No retention period is written in the code.
  - Status: Partial. The caps exist; a time limit and a deletion path were not found.
  - Acceptance: after 200 saved mistakes, the oldest is dropped when a new one is saved.
  - Source: `webui/src/features/linguistic/memory/memory.ts` (`MISTAKES_MAX`); `webui/src/features/linguistic/words/types.ts` (`WORDS_MAX`).

- **fill-in-the-blank-NFR-04 (privacy of model calls)**: The model is called only on the server, with the user's own model settings. The browser never sends the model key or the owner name.
  - Status: Built.
  - Acceptance: the browser bundle has no model call. The server actions are marked as server code.
  - Source: `webui/src/features/linguistic/language-tester/actions/fib.ts` (`"use server"`); `webui/src/features/linguistic/language-tester/lib/generate.ts` (`"server-only"`).

- **fill-in-the-blank-NFR-05 (performance)**: No response-time target is written in the code or the catalogue.
  - Status: Unknown. Nothing to check against; not measured.
  - Acceptance: none defined. A target would need to be set by the project before it can be checked.
  - Source: none found.

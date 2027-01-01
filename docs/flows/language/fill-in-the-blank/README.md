# Fill in the Blank

## Summary

Fill in the Blank is one of three Language Quiz tools. The person picks a CEFR level (the common European scale from A1 for beginner to C2 for proficient), a number of sentences (1 to 10), a situation and an "About you" persona. The AI model writes that many sentences in the language being learned, each with one gap. The person types the missing word into the gap and presses Enter or Check.

- An answer that matches the correct word exactly (ignoring capitals, extra spaces and outer punctuation) is accepted at once, with no AI call.
- Any other answer is sent to the AI model, which grades it as correct, a typo, or incorrect, and gives feedback and one improvement tip.
- The first wrong grade for a sentence is saved to learner memory and to My Words, so the correct sentence comes back for review later.
- The set, the answers and the progress are kept in the browser, so a refresh keeps them.

Terms used in these docs:

- **Language pair**: the native language (the one explanations are written in) and the target language (the one being learned), chosen on the language profile page (`/linguistic/language-profiles`).
- **Gap**: the missing part of a sentence, written as three or more underscores (`____`) in the stored sentence and shown as an input box in the page.
- **Grade**: the AI's judgement of a typed answer, with status `correct`, `typo`, or `incorrect`.
- **Typo**: an answer that is close but not yet right. It is never counted as correct.
- **Learner memory**: the per-user record of mistakes, kept per target language.
- **My Words**: the per-user list of saved words with a review schedule. Fill in the Blank adds the corrected sentence there.
- **Draft**: the form values and the last result, saved in this browser.

## Where it is reached

- Navigation board: Language, then the "Check" group, in `webui/src/features/navigation/lib/app-categories.ts`. The entry is the bare path, so the title shown there is set elsewhere (see Open questions).
- Linguistic hub: the "Check yourself" section in `webui/src/features/linguistic/lib/linguistic-sections.ts` lists the tile from `webui/src/features/linguistic/lib/language-tester-tools.ts`. The tile title is "Fill in the Blank" and its description is "Type the missing word and get help with each mistake."
- Search text: `webui/src/features/navigation/lib/page-descriptions.ts` gives the description "Fill in the missing word and get help with mistakes." with the keywords grammar, vocabulary, test, language, quiz.
- Catalogue: `docs/APP_CATALOGUE.md`, Language section: "Fill in the missing word and get help with mistakes."
- URLs:
  - `/linguistic/language-tester/fib` (the only URL for this app).
- Redirects from old addresses: none found.

## Sub-apps, tabs, and modes

None. The page has one mode. Its two neighbours are separate apps with their own docs:

- Multiple-choice test at `/linguistic/language-tester`: see [../language-quiz/README.md](../language-quiz/README.md).
- Translation challenge at `/linguistic/language-tester/challenge`: see [../translation-challenge/README.md](../translation-challenge/README.md).

They share the form shell and the draft hook, but not this page's quiz, progress, or saved data.

## Access

- Sign-in is required. The authenticated route group layout (`webui/src/app/(authenticated)/layout.tsx`) calls `validateIdentity()` and `requireAccountReady` from `webui/src/features/identity/lib/auth-guard.ts`. A request without a good session is sent to the sign-in page.
- Each server action checks the person again. `getChosenLanguagePairForCurrentUser()` in `webui/src/features/linguistic/language-profiles/lib/profiles-store.ts` gets the signed-in user through `getCurrentIdentity()`, which calls `validateIdentity()`. The owner of any saved data always comes from there, never from the browser.
- A language pair must be chosen first. Without one the page shows "Choose a language pair before using this tool." and the start button stays disabled. If the server is called anyway, it returns "Choose a language pair on the Linguistic page before using this tool."

## Exits and outcomes

- The set can be copied, downloaded as a Markdown file named `fill-in-the-blank`, or regenerated. Copy and Download write the sentences and an answer key; progress is not included.
- "Change settings" (phones only) goes back to the form page.
- "Change" next to the active language pair opens `/linguistic/language-profiles`. "Choose a pair" opens `/linguistic` when no pair is chosen.
- A wrong first answer is saved to learner memory and My Words with no message to the person.
- This page writes no activity log entry (the shared practice logger is not called from this page).
- The generated sentences are not saved on the server. They exist only in the browser draft.

## Open questions

- Navigation title: `app-categories.ts` lists this app as a bare path with no title, and `pages.ts` has no entry for it. The title and its search listing were not traced further.
- Privacy note: the note under the form says "Your language pair and these settings are sent to the AI model." The generation request also sends the learner's goal and the profile's level from the saved profile. Confirm whether the note should name them.
- Draft sharing: the draft key `linguistic.language-tester.fib.v1` has no account in it. Two accounts using the same browser would see the same draft and the same last result. This was confirmed by reading only. Confirm it is intended.
- Destructive actions: "Start over" clears all answers and "Show answer" reveals a sentence, and neither asks for confirmation or offers undo. The project UI rules ask for one or the other (see `design.md`).
- My Words content: the word saved for a mistake is the whole corrected sentence, with the translation as its meaning. `mistakes.ts` says this is intended ("Whole sentences, so the word comes back with its context"). Confirm this matches what a learner expects in My Words, where a "text" is often a single word.
- Repeat saves: a wrong grade is saved only when no grade is on screen. Editing an answer removes the grade, so retyping a wrong answer and checking it again saves the same correction again and raises its count. Confirm this is wanted.
- Full word list: when My Words is full (2,000 words), the memory record is still saved, no word is added, and no message is shown. The error is ignored by `remember()` because `recordMistakeAction` returns a result object instead of throwing. Confirm with a test.
- Sessions: this page is not wrapped in `ToolSessions`, unlike the roleplay page. Confirm it should stay on the plain device draft.
- Test file names: `lib/fib-output.test.ts` and `types/fib-schemas.test.ts` exist, but no `lib/fib-output.ts` or `types/fib-schemas.ts` source file exists. Those tests import from `lib/signatures.ts`, `lib/input.ts`, and `types/index.ts`.
- Error messages from the model layer: `runStructured` (in `webui/src/features/ai/lib/structured.ts`) produces the readable message shown when a generation or grading call fails. Its wording was not read, so no such message is quoted here.
- Voice: the answer field is a `VoiceInput` and each sentence has a `ListenButton`. Their behaviour was not traced, and voice input was not run.
- Not run: the page at phone and desktop widths, light and dark mode, colour contrast, real model responses, and read-aloud. All checks here come from reading the code.
- Sibling links: `../language-quiz/README.md` and `../translation-challenge/README.md` are written by other agents. Whether they exist yet is checked at the end of this job.
- Performance: no timing or load figures were found in the code.

## Index

- [architecture.md](architecture.md): the parts of the app, the server and browser split, the request paths, and the AI calls.
- [flow.md](flow.md): the steps a person takes, and the page specification with the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules, and exceptions to `webui/AGENTS.md`.
- [data.md](data.md): the draft, learner memory, and My Words records, with their fields and lifecycle.
- [requirements.md](requirements.md): the numbered requirements with status, acceptance checks, and sources.

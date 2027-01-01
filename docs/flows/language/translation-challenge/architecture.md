# Translation Challenge: architecture

This file describes the parts of the app, where each part runs, and how a request moves through them. The reader's overview is in [README.md](README.md). Stored records are in [data.md](data.md).

## The parts

All paths are relative to the repository root. The folder `webui/src/features/linguistic/language-tester/` is called the **Language Tester** below. It also holds the multiple-choice test and the fill-in-the-blank test.

**Route and page**

- `webui/src/app/(authenticated)/linguistic/language-tester/challenge/page.tsx`: the route. It is a server component. It sets the browser title and metadata, then renders the client page.
- `webui/src/features/linguistic/language-tester/components/pages/TranslationChallengePage.tsx`: the client page. It holds the settings form, the empty state (the "intro"), and passes the result to the result component. It has the adopted design comment at the top of the file (see [design.md](design.md)).

**Components**

- `webui/src/features/linguistic/language-tester/components/TesterLayout.tsx`: the shared page layout for the three Language Tester pages. It draws the title, the settings form, the privacy note, and the example buttons for phones.
- `webui/src/features/linguistic/language-tester/components/TesterParts.tsx`: the `ResultHeader`. It shows the pair, level, AI label, copy, download, and regenerate buttons, and the stale pair warning.
- `webui/src/features/linguistic/language-tester/components/results/TranslationChallengeResult.tsx`: one challenge. It draws the three-step strip, the source line, the answer box, the check and reveal buttons, the feedback, the model answer, and the cultural tip.

**Browser hooks and shared UI**

- `webui/src/features/linguistic/language-tester/hooks/useTester.ts`: joins the saved form, the request to the server, and the saved result for the three testers. It parses the saved result and ignores it if it does not match the schema.
- `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`: saves the form and result to the browser's local storage after a 300 ms pause, and restores them after the page loads.
- `webui/src/features/learning/explainer/hooks/useToolRequest.ts`: runs a server action, tracks pending and error state, and supports "Stop waiting" for the challenge request.
- `webui/src/features/linguistic/language-profiles/hooks/useFollowLevel.ts`: sets the level control to the learner's saved level once each time that level changes.
- `webui/src/features/linguistic/language-profiles/components/ToolLanguagePair.tsx`: the language pair bar at the top of the tool.
- `webui/src/features/voice/components/ListenButton.tsx`: reads the source line and the model answer aloud.
- `webui/src/features/voice/components/VoiceFields.tsx`: the answer box, with a microphone button for dictation.

**Server actions**

- `webui/src/features/linguistic/language-tester/actions/challenge.ts`: two server actions. `challengeGenerateAction` writes a new challenge. `challengeCheckAction` grades an attempt.

**Server and shared libraries**

- `webui/src/features/linguistic/language-tester/lib/generate.ts`: `generateTester` calls the model through the shared structured-output helper with a zod schema. `asResult` turns an error into a result the browser can read. It is marked server-only.
- `webui/src/features/linguistic/language-tester/lib/signatures.ts`: the model prompts and the output schemas for the challenge and the check, and the order rule that puts the reasoning fields before the verdict.
- `webui/src/features/linguistic/language-tester/lib/input.ts`: `parseOrThrow` checks action input with zod and throws a fixed message when it fails.
- `webui/src/features/linguistic/language-tester/lib/text.ts`: `plain` removes Markdown marks from the model's text. `isExactAnswer` checks whether an attempt matches the correct form, ignoring case and outer punctuation.
- `webui/src/features/linguistic/language-tester/lib/mistakes.ts`: `challengeMistake` decides whether a check becomes a saved mistake, and builds it.
- `webui/src/features/linguistic/language-tester/lib/remember.ts`: runs in the browser. It sends each mistake to the server action that saves it, and ignores failures.
- `webui/src/features/linguistic/language-tester/lib/challenge-flow.ts`: a pure function that works out the current step, the next action, and the words for the step strip.
- `webui/src/features/linguistic/language-tester/lib/options.ts`: the scenario and persona lists, the level list, and `directionLabel`.
- `webui/src/features/linguistic/language-tester/lib/export.ts`: `challengeMarkdown` builds the text for Copy and Download.
- `webui/src/features/linguistic/language-tester/types/index.ts`: the zod schemas and types for the form, the result, the feedback, and the check request. It also holds `ATTEMPT_MAX` (2000 characters) and the three `directions`.

**Learner memory and My Words**

- `webui/src/features/linguistic/memory/actions.ts`: `recordMistakeAction`, the server action that the browser calls to save a mistake.
- `webui/src/features/linguistic/memory/store.ts`: `recordMistake`. It checks the input, writes the mistake to learner memory, and adds the correct form to My Words.
- `webui/src/features/linguistic/memory/memory.ts`: pure rules for adding a mistake and keeping the list to 200 entries.
- `webui/src/features/linguistic/words/lib/words-store.ts` and `words.ts`: the store and pure rules for My Words.

**Profiles, storage, and identity**

- `webui/src/features/linguistic/language-profiles/lib/profiles-store.ts`: reads the chosen language pair, level, and goal from the learner's profile. It is server-only.
- `webui/src/features/user-data/lib/user-data-store.ts`: reads and writes one JSON file per account and namespace, under the user data folder. Updates run inside a file lock and are written atomically (`json-file.ts`).
- `webui/src/features/identity/lib/auth-guard.ts`: `validateIdentity`, which checks the signed-in account.
- `webui/src/features/ai/lib/llm.ts`: `getLlmForCurrentUser` picks the model for the account. `getCurrentIdentity` calls `validateIdentity`.
- `webui/src/features/ai/lib/structured.ts`: `runStructured` makes one forced tool call and checks the answer with zod.

## Server and browser split

- **Runs on the server:** both server actions, the model calls, reading the language profile, and writing learner memory and My Words. These use `"server-only"` modules, so the model key and the files never reach the browser.
- **Runs in the browser:** the settings form, the draft in local storage, the attempt text, the reveal toggle, the step strip, the check button state, and the decision to send a mistake. The result component calls `remember` only when the pair has not changed since the challenge was made.
- **Why it matters:** the server takes the learner's languages and level from the saved profile, not from the browser. The browser does send the challenge text and the reference answer to the check action, and the server trusts them (see the Open questions in [README.md](README.md)).

## Request paths

Generate a challenge:

```
Press "New challenge" → challengeGenerateAction
  → parseOrThrow(ChallengeFormSchema)
  → getChosenLanguagePairForCurrentUser (reads the profile for the account)
  → pick a direction (server, at random when "random")
  → generateTester (light model tier, temperature 0.8)
  → runStructured: one forced tool call, "write_translation_challenge"
  → plain() on the instruction, the source line, and the highlighted words
  → browser stores the result in the draft
```

Check an attempt:

```
Press "Check my answer" → challengeCheckAction
  → parseOrThrow(ChallengeCheckRequestSchema)
  → getChosenLanguagePairForCurrentUser
  → generateTester (default model tier, temperature 0.2)
  → runStructured: one forced tool call, "grade_translation"
  → browser stores progress.feedback and progress.checkedAttempt
  → if the pair is unchanged and challengeMistake returns a mistake:
      remember → recordMistakeAction → recordMistake
        → learner memory file (mistakes list)
        → My Words file (if the correct form is new for the language)
```

## Connections to other apps

- **Language Tester siblings:** the multiple-choice test and the fill-in-the-blank test share the layout (`TesterLayout`), the draft hook, and the result header. They are documented in `../language-quiz/README.md` and `../fill-in-the-blank/README.md`.
- **Learner memory:** mistakes go to the "linguistic-memory" store, which the other language tools also write to. It is read by the memory views of the language apps (not read in this pass).
- **My Words:** the saved correct form joins the "linguistic-words" store, which holds every word the learner has saved for review.
- **Language profiles:** this app only reads the profile (pair, level, goal). Profiles are set on the Linguistic page.
- **Not connected:** there is no link to the activity log. The check does not call `recordPractice` (the challenge only calls `remember`).

## AI and external calls

The app makes two model calls per action. Both run on the server through `runStructured`. The app does not call the model from the browser.

- **Generate (`challengeGenerateAction`):** the model receives the learner's target language, native language, CEFR level, the situation (or "Random: choose a realistic scenario for this level."), the persona (or "Random: choose a plausible persona."), the chosen direction, the learner's goal from the profile, a random seed, and the optional focus text. It returns one challenge: the instruction, the source line, the reference answer, up to 12 highlighted words, and a cultural tip. The app removes Markdown from the text before it is shown.
- **Check (`challengeCheckAction`):** the model receives the native language, target language, the learner's CEFR level from the profile, the direction, the source line, the reference answer, and the learner's attempt. It returns feedback, a corrected version (or none), one improvement tip (or none), and a verdict of "correct", "close", or "incorrect".
- **What the learner sees on failure:**
  - Generate: the message appears in an alert above the submit button. The settings are kept. The server message is shown if it is readable, otherwise "Something went wrong. Please try again.".
  - Check: the server message appears in an alert under the answer. If the request itself fails, the page shows "Could not check your attempt. It is still here, so try again.". The attempt is kept in both cases.
- **Labels:** the result header says "AI-generated, so it can be wrong". The privacy note under the form says "Your language pair and these settings are sent to the AI model. Your attempt is sent only when you press Check.".

**eu-compliance-review applies.** The app sends personal text (the learner's attempt) and settings to a model, and it stores the challenge and feedback in the browser and the mistakes on the server. See [requirements.md](requirements.md) for the related non-functional needs.

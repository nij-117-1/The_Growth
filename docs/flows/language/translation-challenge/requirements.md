# Translation Challenge: requirements

Each requirement has an ID, a status, a one-line acceptance check, and its source. Statuses:

- **Built:** the code does this and it was read.
- **Partial:** the code does part of it. The missing part is named.
- **Not built:** the catalogue or brief asks for it, and the code does not do it.
- **Unknown:** it could not be confirmed by reading alone.

Source paths are relative to the repository root.

## Functional requirements

- **TRANSLATION-CHALLENGE-FR-01:** the learner can generate one challenge from the form (level, situation, persona, direction, focus).
  - **Status:** Built.
  - **Acceptance:** with a chosen pair and valid fields, "New challenge" shows the instruction, the source line, the direction label, and the step strip at step 1 ("Write your translation").
  - **Source:** `webui/src/features/linguistic/language-tester/actions/challenge.ts` (`challengeGenerateAction`); `webui/src/features/linguistic/language-tester/components/pages/TranslationChallengePage.tsx`.

- **TRANSLATION-CHALLENGE-FR-02:** the "Random" direction picks one of the three directions on the server.
  - **Status:** Built.
  - **Acceptance:** with direction "random", the saved `test_type` is `translate_to_target`, `translate_to_native`, or `explain_meaning`.
  - **Source:** `challenge.ts` lines 27 to 28.

- **TRANSLATION-CHALLENGE-FR-03:** the learner can check an answer. The check returns a verdict, corrections when needed, and one tip.
  - **Status:** Built.
  - **Acceptance:** with a non-empty answer, "Check my answer" shows one of the three verdict labels. "Corrected:" appears only when `corrected_version` is not null.
  - **Source:** `challenge.ts` (`challengeCheckAction`); `webui/src/features/linguistic/language-tester/lib/signatures.ts` (`checkSchema`); `components/results/TranslationChallengeResult.tsx` lines 195 to 213.

- **TRANSLATION-CHALLENGE-FR-04:** the model answer and the cultural tip are hidden until the learner reveals them or checks the answer.
  - **Status:** Built.
  - **Acceptance:** on a new challenge, neither "Cultural tip" nor the model answer is shown. After "Show model answer" or a check, the model answer is shown, and the tip is shown after a check or a reveal.
  - **Source:** `TranslationChallengeResult.tsx` lines 217 to 232.

- **TRANSLATION-CHALLENGE-FR-05:** feedback is marked out of date when the answer changes, and "Check again" is enabled.
  - **Status:** Built.
  - **Acceptance:** after a check, editing the answer adds "(for your earlier answer)" to the verdict, and the button reads "Check again" and is enabled.
  - **Source:** `TranslationChallengeResult.tsx` lines 51, 52, 175, 200.

- **TRANSLATION-CHALLENGE-FR-06:** the answer, the challenge, and the feedback survive a reload in the same browser.
  - **Status:** Built.
  - **Acceptance:** type an answer, check it, reload the page. The answer, the feedback, and the challenge are all shown again.
  - **Source:** `webui/src/features/linguistic/language-tester/hooks/useTester.ts` (comment on saved results); `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`.

- **TRANSLATION-CHALLENGE-FR-07:** the step strip and the next action follow the state of the answer.
  - **Status:** Built.
  - **Acceptance:** an empty answer shows step 1 "Write your translation". After a "correct" verdict, step 3 shows "Correct. Ready for another?" and the main button is "Next challenge".
  - **Source:** `webui/src/features/linguistic/language-tester/lib/challenge-flow.ts`; `TranslationChallengeResult.tsx` lines 84 to 118 and 168 to 177. The pure logic has a test file, `lib/challenge-flow.test.ts`.

- **TRANSLATION-CHALLENGE-FR-08:** after a check, a mistake is saved to learner memory, and the correct form is added to My Words, under the rules in [data.md](data.md).
  - **Status:** Built.
  - **Acceptance:** a "close" verdict for translation into the target language adds a mistake with `activity` "language-tester", and adds the corrected version to My Words with `source` "mistake".
  - **Source:** `webui/src/features/linguistic/language-tester/lib/mistakes.ts` (`challengeMistake`); `lib/remember.ts`; `webui/src/features/linguistic/memory/store.ts` (`recordMistake`).

- **TRANSLATION-CHALLENGE-FR-09:** nothing is saved for a "correct" verdict, or when the target language has changed since the challenge was made.
  - **Status:** Built.
  - **Acceptance:** a "correct" verdict adds no mistake and no word. A check after the target language changed adds nothing.
  - **Source:** `mistakes.ts` line 35; `TranslationChallengeResult.tsx` line 71.

- **TRANSLATION-CHALLENGE-FR-10:** the level control follows the learner's saved level, once for each change. A level picked in the page stays until the saved level changes.
  - **Status:** Built.
  - **Acceptance:** change the saved level on the Linguistic page. The next visit sets the Level control to it. A different level chosen afterwards is kept on the next visit.
  - **Source:** `webui/src/features/linguistic/language-profiles/hooks/useFollowLevel.ts`; `TranslationChallengePage.tsx` line 84.

- **TRANSLATION-CHALLENGE-FR-11:** "Next challenge" and "Regenerate" make a new challenge with the same settings.
  - **Status:** Built.
  - **Acceptance:** after a challenge, both buttons produce a new challenge with the same Level, Situation, Direction, About you, and Focus values.
  - **Source:** `TranslationChallengePage.tsx` lines 133 and 139; `TranslationChallengeResult.tsx` line 169.

- **TRANSLATION-CHALLENGE-FR-12:** the learner can copy or download the challenge as Markdown.
  - **Status:** Built.
  - **Acceptance:** "Copy" shows "Copied" and puts the text on the clipboard. "Download" saves the file under the name `translation-challenge`.
  - **Source:** `TranslationChallengePage.tsx` line 132; `webui/src/features/linguistic/language-tester/lib/export.ts` (`challengeMarkdown`); `webui/src/features/learning/explainer/components/ResultActions.tsx`. The file extension was not read (see [README.md](README.md)).

- **TRANSLATION-CHALLENGE-FR-13:** a warning shows when the challenge was made for a different language pair.
  - **Status:** Built.
  - **Acceptance:** change the target language after a challenge is made. The result header says "This was made for {native} → {target}" and suggests "Use Regenerate for a new set."
  - **Source:** `webui/src/features/linguistic/language-tester/components/TesterParts.tsx` lines 22 to 36.

- **TRANSLATION-CHALLENGE-FR-14:** the learner can hear the source line, and for translation into the target language, the model answer.
  - **Status:** Built.
  - **Acceptance:** the "Listen" button on the source line reads it aloud, and the button changes to "Stop" while it plays.
  - **Source:** `TranslationChallengeResult.tsx` lines 133 and 221 to 223; `webui/src/features/voice/components/ListenButton.tsx`.

- **TRANSLATION-CHALLENGE-FR-15:** the answer is limited to 2000 characters, and an empty answer cannot be checked.
  - **Status:** Built.
  - **Acceptance:** the answer box stops at 2000 characters. "Check my answer" is disabled while the box is empty.
  - **Source:** `webui/src/features/linguistic/language-tester/types/index.ts` (`ATTEMPT_MAX`, `ChallengeCheckRequestSchema`); `TranslationChallengeResult.tsx` lines 52 and 157.

- **TRANSLATION-CHALLENGE-FR-16:** the learner can stop waiting for a new challenge. The page then shows a notice and does not show a late result.
  - **Status:** Partial. Stop waiting works for generating a challenge only. Checking an answer cannot be stopped.
  - **Acceptance:** press "Stop waiting" during generation. The notice "Stopped waiting. The server may still finish, and nothing new is shown." appears, and no new challenge is shown when the server replies.
  - **Source:** `TranslationChallengePage.tsx` line 101; `webui/src/features/learning/explainer/hooks/useToolRequest.ts` (`cancel`); `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx` lines 279 to 280 and 319 to 323.

- **TRANSLATION-CHALLENGE-FR-17:** without a chosen language pair, the page disables the new challenge action and says why.
  - **Status:** Built.
  - **Acceptance:** with no pair chosen, "New challenge" is disabled, and the pair bar says "Choose a pair" with a link to the Linguistic page. The server returns "Choose a language pair on the Linguistic page before using this tool." if called anyway.
  - **Source:** `webui/src/features/linguistic/language-profiles/lib/profiles-store.ts` line 38; `TranslationChallengePage.tsx` line 149; `webui/src/features/linguistic/language-profiles/components/ToolLanguagePair.tsx` lines 19 to 21.

- **TRANSLATION-CHALLENGE-FR-18:** the example buttons start a challenge for a fixed situation.
  - **Status:** Built.
  - **Acceptance:** pressing "Asking for directions", "A doctor's appointment", or "Negotiating a rent" sets Situation to that text and makes a challenge.
  - **Source:** `TranslationChallengePage.tsx` lines 87 to 90 and 122.

- **TRANSLATION-CHALLENGE-FR-19:** the draft can be reset to defaults or cleared. Clearing needs a second tap within four seconds.
  - **Status:** Built.
  - **Acceptance:** "Clear saved draft" shows "Tap again to clear" and clears only after the second tap. "Reset to defaults" resets the form and clears the challenge in one tap.
  - **Source:** `webui/src/features/learning/explainer/components/DraftStatus.tsx`; `webui/src/features/linguistic/language-tester/components/TesterLayout.tsx`.

- **TRANSLATION-CHALLENGE-FR-20:** the languages and level used in the prompts come from the learner's saved profile on the server, not from the browser.
  - **Status:** Partial. The generate and check actions read the pair, level, and goal from the server. The check action also takes the source line and the reference answer from the browser, and does not compare them with the generated set.
  - **Acceptance:** sending a different pair from the browser does not change the languages in the prompt. Sending a different reference answer does change the grade (this is the gap).
  - **Source:** `challenge.ts` lines 25 and 66 (server pair); lines 63 and 75 to 77 (the source line, reference answer, and attempt come from the browser request).

### Not built

- None. The catalogue purpose (translate a real-life line and get it corrected) is met by FR-01 to FR-03.

## Non-functional requirements

- **TRANSLATION-CHALLENGE-NFR-01 (accessibility):** verdicts and errors are announced, the current step is marked, and the buttons that read text aloud have labels.
  - **Status:** Partial. The attributes are in the code. Not tested with a screen reader. The draft menu and icon buttons are labelled. The Ctrl/⌘ + Enter shortcut has no hint in the answer card.
  - **Acceptance:** with a screen reader, a new verdict is announced, and the step list reads the current step.
  - **Source:** `TranslationChallengeResult.tsx` lines 84 to 95, 188, 195, 222; `webui/src/features/learning/explainer/components/FormActions.tsx` lines 36 to 38.

- **TRANSLATION-CHALLENGE-NFR-02 (language):** the page text is in English. The instruction, feedback, and tip are written in the learner's native language, and the source line in the language being learned.
  - **Status:** Built (by the prompts). The model's language was not checked with real output.
  - **Acceptance:** a challenge shows its instruction in the native language, and its source line in the target language.
  - **Source:** `webui/src/features/linguistic/language-tester/lib/signatures.ts` (`CHALLENGE_INSTRUCTIONS`, `CHECK_INSTRUCTIONS`).

- **TRANSLATION-CHALLENGE-NFR-03 (privacy notice):** the learner is told what is sent to the model, and that the attempt is sent only on "Check".
  - **Status:** Built.
  - **Acceptance:** the text "Your language pair and these settings are sent to the AI model. Your attempt is sent only when you press Check." appears under the form.
  - **Source:** `TranslationChallengePage.tsx` line 107; `TesterLayout.tsx` line 145.

- **TRANSLATION-CHALLENGE-NFR-04 (AI label):** the output is labelled as AI-generated, and the learner can regenerate or correct it.
  - **Status:** Built.
  - **Acceptance:** the result header shows "AI-generated, so it can be wrong". "Regenerate" and "Check again" are available.
  - **Source:** `webui/src/features/linguistic/language-tester/components/TesterParts.tsx` line 27.

- **TRANSLATION-CHALLENGE-NFR-05 (data ownership):** server data is kept for the signed-in account. The browser draft is kept per browser.
  - **Status:** Built.
  - **Acceptance:** two accounts do not see each other's mistakes or words. The draft is not sent to the server.
  - **Source:** `webui/src/features/linguistic/memory/store.ts` (`getCurrentIdentity`); `webui/src/features/linguistic/words/lib/words-store.ts`; `webui/src/features/user-data/lib/user-data-store.ts` (`fileFor`).

- **TRANSLATION-CHALLENGE-NFR-06 (retention):** there is no written rule for how long drafts, mistakes, or words are kept. The mistakes list is capped at 200 and My Words at 2000.
  - **Status:** Unknown. No policy was found. The caps are built.
  - **Acceptance:** a retention rule is written for each record in [data.md](data.md).
  - **Source:** `webui/src/features/linguistic/memory/memory.ts` (`MISTAKES_MAX`); `webui/src/features/linguistic/words/types.ts` (`WORDS_MAX`).

- **TRANSLATION-CHALLENGE-NFR-07 (speed):** generating and checking wait for the model. No timeout was found in this page's code.
  - **Status:** Unknown. The model helper was not read for timeouts.
  - **Acceptance:** a slow model shows "Writing your challenge…" or "Checking…" and a failure returns an alert in a reasonable time.
  - **Source:** `webui/src/features/linguistic/language-tester/lib/generate.ts`; `webui/src/features/ai/lib/structured.ts`.

- **TRANSLATION-CHALLENGE-NFR-08 (phone layout):** touch targets are at least 44px on phones, and the main buttons stay at the bottom of the screen.
  - **Status:** Unknown. The classes are in the code (`h-11`, `max-md:sticky`). Not run on a phone.
  - **Acceptance:** on a phone-sized window, the check button and the reveal button are at least 44px tall and stay visible while the feedback scrolls.
  - **Source:** `TranslationChallengeResult.tsx` lines 167, 173, 178 and 195; `webui/src/features/learning/explainer/components/FormActions.tsx` line 45.

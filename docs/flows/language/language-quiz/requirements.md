# Language Quiz: requirements

Each requirement has an ID, a status, a one-line acceptance check, and its source. Statuses:

- **Built**: the code does it, and it was confirmed by reading.
- **Partial**: the code does part of it.
- **Not built**: the catalogue or brief asks for it, and this app does not do it.
- **Unknown**: not confirmed by reading or by a run.

Nothing was run in a browser or against a model. Every acceptance check is a check to do by hand.

## Functional requirements

1. **LANGUAGE-QUIZ-FR-01**: The form asks for Level, Situation, Questions, About you, and Focus.
   - Status: Built.
   - Acceptance: the page shows the Level select, the Situation select, a Questions slider from 1 to 10, and a "More options" group with "About you" and "Focus (optional)".
   - Source: `webui/src/features/linguistic/language-tester/components/TesterLayout.tsx` (lines 86 to 137); `components/pages/LanguageTesterPage.tsx` (lines 23 to 29).

2. **LANGUAGE-QUIZ-FR-02**: Level starts at the saved profile level, or B1 if none is saved, and follows a later change to the saved level.
   - Status: Built.
   - Acceptance: with a saved level of C1, the Level select shows C1 on the first visit after the profile change.
   - Source: `LanguageTesterPage.tsx` (lines 48 to 57); `webui/src/features/linguistic/language-profiles/hooks/useFollowLevel.ts`.

3. **LANGUAGE-QUIZ-FR-03**: Each test has the number of questions chosen, and each question has four options, A to D, with one correct letter.
   - Status: Built.
   - Acceptance: with Questions set to 3, the result has three questions, each with options A to D and one letter in "correct".
   - Source: `webui/src/features/linguistic/language-tester/lib/signatures.ts` (`assessmentSchema`, which requires the count); `types/index.ts` (`AssessmentFormSchema`).

4. **LANGUAGE-QUIZ-FR-04**: The options are shuffled on the server, so the correct letter is not always the same.
   - Status: Built.
   - Acceptance: over repeated runs, the correct letter is not always the same letter.
   - Source: `webui/src/features/linguistic/language-tester/actions/assessment.ts` (`shuffleOptions`, lines 15 to 29). The acceptance check has not been run.

5. **LANGUAGE-QUIZ-FR-05**: A test cannot start until a language pair is chosen.
   - Status: Built.
   - Acceptance: with no pair chosen, "Start test" is disabled and the pair bar reads "Choose a language pair before using this tool."
   - Source: `webui/src/features/linguistic/language-profiles/components/ToolLanguagePair.tsx` (lines 16 to 25); `TesterLayout.tsx` (line 140, `disabled={!pairChosen}`).

6. **LANGUAGE-QUIZ-FR-06**: The test is written in the target language, with explanations in the native language.
   - Status: Partial. Explanations are asked for in the native language. The prompt does not say which language the question text and options must be written in.
   - Acceptance: an explanation is in the native language. The question text is in the target language (not yet confirmed by a run).
   - Source: `webui/src/features/linguistic/language-tester/lib/signatures.ts` (`ASSESSMENT_INSTRUCTIONS`, lines 14 to 24).

7. **LANGUAGE-QUIZ-FR-07**: Answers can be changed until checked, and "Check answers" is enabled only when every question has an answer.
   - Status: Built.
   - Acceptance: with five questions and four answered, "Check answers" is disabled, and it is enabled after the fifth answer.
   - Source: `webui/src/features/linguistic/language-tester/components/quiz/AssessmentQuiz.tsx` (line 226, `disabled={unanswered > 0}`; lines 64 and 69).

8. **LANGUAGE-QUIZ-FR-08**: After checking, the score shows as "Score: X / Y", and each answered question shows "Correct" or "Not quite — the answer is X." with its explanation.
   - Status: Built.
   - Acceptance: a check with four right answers out of five shows "Score: 4 / 5" and one "Not quite" line with an explanation.
   - Source: `AssessmentQuiz.tsx` (line 112 for the summary; lines 338 to 360 for the feedback).

9. **LANGUAGE-QUIZ-FR-09**: "Retry missed" keeps the right answers and clears the wrong ones, and "Start over" clears every answer.
   - Status: Built.
   - Acceptance: after a check with two wrong answers, "Retry missed (2)" leaves three answers selected, and "Start over" leaves none.
   - Source: `AssessmentQuiz.tsx` (`retryMissed` and `handleReset`, lines 94 to 109).

10. **LANGUAGE-QUIZ-FR-10**: After checking, one next-step box shows one of three messages, based on the score.
    - Status: Built.
    - Acceptance: a score under 80% shows "Read the explanations for the … you missed, then retry them."; 80% or more with a higher level shows the suggested level; 80% or more at C2 shows "Keep going at this level, or try a new situation."
    - Source: `webui/src/features/linguistic/language-tester/lib/scores.ts` (`nextStep`, `READY_RATIO` = 0.8); `AssessmentQuiz.tsx` (lines 133 to 153).

11. **LANGUAGE-QUIZ-FR-11**: "Try {level} next" writes a new test one level up.
    - Status: Built.
    - Acceptance: on a B1 test with a score of 4 of 5, "Try B2 next" writes a new B2 test.
    - Source: `AssessmentQuiz.tsx` (line 141); `LanguageTesterPage.tsx` (line 179, `onNextLevel`).

12. **LANGUAGE-QUIZ-FR-12**: Answers and the checked state survive a page refresh.
    - Status: Built.
    - Acceptance: answer two questions, refresh, and the two answers are still selected.
    - Source: `AssessmentQuiz.tsx` (lines 37 to 38, and the comment at line 6); `webui/src/features/learning/explainer/hooks/usePersistedForm.ts`.

13. **LANGUAGE-QUIZ-FR-13**: Each wrong answer is recorded in learner memory and in My Words (source `mistake`), but only when the test's target language matches the saved pair.
    - Status: Built.
    - Acceptance: check a test with one wrong answer, and the mistake appears in learner memory and the word in My Words. When the saved pair has changed, neither is written.
    - Source: `AssessmentQuiz.tsx` (line 71); `webui/src/features/linguistic/language-tester/lib/mistakes.ts` (`mcqMistakes`); `lib/remember.ts`; `webui/src/features/linguistic/memory/store.ts` (`recordMistake`, lines 33 to 46).

14. **LANGUAGE-QUIZ-FR-14**: Past scores keeps the last 10 tests in this browser, newest first. A check of the same test replaces its earlier entry, and clearing needs a second tap.
    - Status: Built.
    - Acceptance: check one test, check it again, and the list has one entry for it. Press "Clear scores" twice to empty it.
    - Source: `webui/src/features/linguistic/language-tester/lib/scores.ts` (`upsertScore`, `SCORE_HISTORY_LIMIT`); `components/quiz/ScoreTrail.tsx`.

15. **LANGUAGE-QUIZ-FR-15**: The result is labelled "AI-generated, so it can be wrong", shows the pair and level, and warns when the saved pair has changed since the test was made.
    - Status: Built.
    - Acceptance: after changing the saved pair, the result shows "This was made for … Use Regenerate for a new set."
    - Source: `webui/src/features/linguistic/language-tester/components/TesterParts.tsx` (lines 21 to 39).

16. **LANGUAGE-QUIZ-FR-16**: The result can be copied, downloaded as Markdown (`multiple-choice-test.md`), and regenerated.
    - Status: Built.
    - Acceptance: Download saves a file named `multiple-choice-test.md` that contains the questions and an answer key.
    - Source: `TesterParts.tsx` (line 29); `webui/src/features/learning/explainer/components/ResultActions.tsx` (line 60); `webui/src/features/linguistic/language-tester/lib/export.ts` (`assessmentMarkdown`).

17. **LANGUAGE-QUIZ-FR-17**: "Stop waiting" stops the page from waiting on a run, and shows a notice.
    - Status: Built (by reading). The server may still finish; its result is dropped.
    - Acceptance: press "Stop waiting" during "Writing your questions…" and the notice "Stopped waiting. The server may still finish, and nothing new is shown." appears.
    - Source: `webui/src/features/learning/explainer/components/ExplainerPageShell.tsx` (lines 79 and 278 to 281); `LanguageTesterPage.tsx` (line 150).

18. **LANGUAGE-QUIZ-FR-18**: A failed run shows its message above the Start button, and the form values are kept.
    - Status: Built.
    - Acceptance: with no model profile, the alert reads "Add a model profile in Settings > AI, or ask an admin to configure a shared key." and the Situation value is unchanged.
    - Source: `webui/src/features/learning/explainer/components/FormActions.tsx` (lines 35 to 43, `role="alert"`); `webui/src/features/ai/lib/llm.ts` (line 64).

19. **LANGUAGE-QUIZ-FR-19**: With no test, the page shows a sample question and three example buttons.
    - Status: Built.
    - Acceptance: at 1024px or wider, with no test, the sample question is shown, and "Ordering food at a café" starts a test.
    - Source: `LanguageTesterPage.tsx` (lines 33 to 45 and 80 to 136).

20. **LANGUAGE-QUIZ-FR-20**: "Random" in Situation and About you lets the model choose.
    - Status: Built.
    - Acceptance: leaving Situation on "Random" gives a test that uses a situation the model picked.
    - Source: `webui/src/features/linguistic/language-tester/lib/options.ts` (`withRandom`); `webui/src/lib/random-choice.ts` (`choiceText`); `actions/assessment.ts` (lines 45 and 46).

21. **LANGUAGE-QUIZ-FR-21**: Fill-in-the-blank, translation challenges, and coached roleplays at the learner's level are offered from this app.
    - Status: Not built on this page. Fill-in-the-blank and translation challenges are separate routes (`/fib` and `/challenge`). Roleplay is a redirect to `/linguistic/roleplay`.
    - Acceptance: `/linguistic/language-tester` offers only the multiple-choice test.
    - Source: `docs/APP_CATALOGUE.md` (line 115, the catalogue purpose); `webui/src/app/(authenticated)/linguistic/language-tester/roleplay/page.tsx`.

22. **LANGUAGE-QUIZ-FR-22**: Memory and My Words writes belong to the signed-in user, and the browser cannot set the languages or the owner.
    - Status: Built.
    - Acceptance: the generate action's input has no language or user field, and the languages come from the saved profile.
    - Source: `webui/src/features/linguistic/language-tester/types/index.ts` (`AssessmentFormSchema`, which has no language field); `actions/assessment.ts` (lines 34 and 35); `webui/src/features/linguistic/language-profiles/lib/profiles-store.ts` (lines 31 to 41).

## Non-functional requirements

- **LANGUAGE-QUIZ-NFR-01 (accessibility)**: Status: Built by reading, not tested with assistive technology or contrast tools.
  - Check: Tab reaches every option and button. Arrow keys move between options. Errors are announced as alerts.
  - Source: `AssessmentQuiz.tsx` (lines 281 to 316, radio group and arrow keys); `QuizNav.tsx` (labelled question buttons); `FormActions.tsx` (line 37).

- **LANGUAGE-QUIZ-NFR-02 (language)**: Status: Partial, for the reason given in FR-06. The interface is in English. Explanations are in the learner's native language.
  - Check: the interface text is in English; a question explanation is in the native language.
  - Source: `LanguageTesterPage.tsx` (line 144); `signatures.ts` (line 18).

- **LANGUAGE-QUIZ-NFR-03 (retention)**: Status: Built.
  - Check: Past scores holds at most 10 entries; learner memory holds at most 200 mistakes; My Words holds at most 2000 words; the draft stays until it is cleared.
  - Source: `scores.ts` (`SCORE_HISTORY_LIMIT` = 10); `webui/src/features/linguistic/memory/memory.ts` (`MISTAKES_MAX` = 200); `webui/src/features/linguistic/words/types.ts` (`WORDS_MAX` = 2000).

- **LANGUAGE-QUIZ-NFR-04 (privacy of AI input)**: Status: Partial. The free-text fields and the learner's goal are sent to the model. The privacy note under the button does not list the goal.
  - Check: the privacy note names the data sent, including the goal.
  - Source: `actions/assessment.ts` (lines 41 to 49); `LanguageTesterPage.tsx` (line 156).

- **LANGUAGE-QUIZ-NFR-05 (performance)**: Status: Unknown. No timing target is in the code, and nothing was measured.
  - Check: measure the time from "Start test" to the result on a typical connection.
  - Source: none.

- **LANGUAGE-QUIZ-NFR-06 (AI calls on the server)**: Status: Built.
  - Check: the generation module imports `server-only`, and the browser never calls the model.
  - Source: `webui/src/features/linguistic/language-tester/lib/generate.ts` (line 7).

- **LANGUAGE-QUIZ-NFR-07 (theme and dark mode)**: Status: Partial. The quiz files use theme tokens and no raw colour codes. Light and dark mode were not checked in a browser.
  - Check: every colour in the quiz has a light and a dark value, and the contrast meets WCAG 2.2 AA.
  - Source: `webui/src/features/linguistic/language-tester/components/` (search for raw colour codes found none in the quiz files).

- **LANGUAGE-QUIZ-NFR-08 (master-subject scope)**: Status: Unknown. The files read for this app do not call `inMasterSubjectScope`. Whether this app needs it was not decided in the code.
  - Check: confirm with the owners of the learner memory and My Words stores whether they are scoped to the active master subject.
  - Source: `webui/src/features/linguistic/memory/store.ts`; `webui/src/features/linguistic/words/lib/words-store.ts`.

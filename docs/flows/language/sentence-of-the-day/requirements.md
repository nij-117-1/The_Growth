# Sentence of the Day: requirements

Status meanings: **Built**, **Partial**, **Not built**, **Unknown** (checked by reading only).

## Functional

- **SENTENCE-OF-THE-DAY-FR-01**: Gives one sentence per day for the chosen Situation and Level; the same choices on the same day return the same sentence.
  - Status: Built.
  - Acceptance: pressing "Get today's sentence" twice with the same choices returns the same sentence without a second model call.
  - Source: `webui/src/features/linguistic/sentence-of-the-day/actions/generate.ts`, `lib/history.ts` (`findStoredSentence`, `storeSentence`).
- **SENTENCE-OF-THE-DAY-FR-02**: Offers Situation (Random, Business, Casual, Literary, Romantic, Travel) and Level (Random, Beginner, Intermediate, Advanced, Native Level).
  - Status: Built.
  - Acceptance: the two fields show these labels; Random is the default.
  - Source: `lib/options.ts`, `components/pages/SentenceOfTheDayPage.tsx`.
- **SENTENCE-OF-THE-DAY-FR-03**: Shows the sentence with pronunciation, word-for-word and natural translation, grammar, culture, and substitution options.
  - Status: Built.
  - Acceptance: the card shows "Word for word:" followed by the literal translation, and the sections "Grammar", "Culture and when to say it", "Change one word".
  - Source: `components/results/SentenceOfTheDayResult.tsx`, `types/index.ts`.
- **SENTENCE-OF-THE-DAY-FR-04**: Hides the meaning until the learner asks for it.
  - Status: Built.
  - Acceptance: stage 1 shows only "Show meaning"; the natural translation appears after it.
  - Source: `SentenceOfTheDayResult.tsx` (`stage`).
- **SENTENCE-OF-THE-DAY-FR-05**: Checks the learner's typed recall in the browser, word by word.
  - Status: Built.
  - Acceptance: a correct typed sentence shows "Correct. You have it."; a partial one shows "{n} of {total} words…".
  - Source: `components/results/RecallPractice.tsx`, `lib/recall.ts`.
- **SENTENCE-OF-THE-DAY-FR-06**: Marks a sentence as said from memory once, and shows it on a seven-day strip.
  - Status: Built.
  - Acceptance: "Mark as practised" changes to "Practised. It counts toward your last 7 days."; a second press keeps the first date.
  - Source: `actions/practise.ts`, `lib/history.ts` (`markSentencePractisedForCurrentUser`), `components/results/PracticeWeek.tsx`.
- **SENTENCE-OF-THE-DAY-FR-07**: Keeps earlier sentences and lets the learner reopen one without a model call.
  - Status: Built.
  - Acceptance: "Earlier sentences ({n})" lists them; "Show" opens one and no request is made.
  - Source: `components/results/SentenceHistory.tsx`, `SentenceOfTheDayPage.tsx` (`openEarlier`).
- **SENTENCE-OF-THE-DAY-FR-08**: Lets the learner save the sentence to My Words.
  - Status: Built.
  - Acceptance: "Save word" adds the sentence with source `sentence`.
  - Source: `SentenceOfTheDayResult.tsx`, `words/components/SaveWordButton.tsx`.
- **SENTENCE-OF-THE-DAY-FR-09**: Avoids repeating earlier sentences in the same language.
  - Status: Built.
  - Acceptance: the model receives up to 30 earlier sentences in the same language as "Sentences already given".
  - Source: `actions/generate.ts`.
- **SENTENCE-OF-THE-DAY-FR-10**: Asks for the pair before making a sentence.
  - Status: Built.
  - Acceptance: with no pair, "Get today's sentence" is disabled and the pair bar asks for one.
  - Source: `SentenceOfTheDayPage.tsx` (`disabled={!chosen}`), `actions/generate.ts` (`ProfileError`).

## Non-functional

- **SENTENCE-OF-THE-DAY-FR-NFR-01** (accessibility): The sentence has a language attribute; the history and strip have labels; status uses `role="status"`.
  - Status: Partial. Attributes and labels: Built. Screen-reader run: Unknown (not run).
  - Source: `SentenceOfTheDayResult.tsx`, `SentenceHistory.tsx`, `PracticeWeek.tsx`.
- **SENTENCE-OF-THE-DAY-FR-NFR-02** (retention): Sentences are kept per user, up to 60.
  - Status: Built.
  - Source: `lib/history.ts` (`MAX_ENTRIES`).
- **SENTENCE-OF-THE-DAY-FR-NFR-03** (privacy): The pair, the date, the choices, the goal and earlier sentences go to the model.
  - Status: Built (notice). The notice's study-subject claim is not implemented; see README Open questions. Review under `eu-compliance-review`: Unknown.
  - Source: `actions/generate.ts`, `SentenceOfTheDayPage.tsx`.

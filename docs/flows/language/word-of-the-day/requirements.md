# Word of the Day: requirements

Status meanings: **Built**, **Partial**, **Not built**, **Unknown** (checked by reading only).

## Functional

- **WORD-OF-THE-DAY-FR-01**: Gives one word per day for the chosen options; the same options on the same day return the same word.
  - Status: Built.
  - Acceptance: pressing "Show today's word" twice with the same options returns the same word without a second model call.
  - Source: `webui/src/features/linguistic/word-of-the-day/actions/generate.ts`, `lib/daily-store.ts` (`findTodaysWord`, `saveTodaysWord`).
- **WORD-OF-THE-DAY-FR-02**: Lets the learner choose a style, a theme and a special request, with Random as the default.
  - Status: Built.
  - Acceptance: the options show "Word style" (Random, Basic, Academic, Poetic, Slang), "Theme" (Random, the eight presets, "Other / Custom") and "Special request".
  - Source: `lib/options.ts`, `components/results/OptionsDisclosure.tsx`, `components/pages/WordOfTheDayPage.tsx`.
- **WORD-OF-THE-DAY-FR-03**: Shows the word with its reading, translation, meaning, how to say it, an example, and four collapsed detail sections.
  - Status: Built.
  - Acceptance: the result shows the headings "How to say it", "When to use it", "How the word is built", "A short history", "Related words".
  - Source: `components/results/WordOfTheDayResult.tsx`, `lib/format.ts` (`wotdDetails`).
- **WORD-OF-THE-DAY-FR-04**: Lets the learner save the word to My Words.
  - Status: Built.
  - Acceptance: "Save word" adds the word with source `word-of-the-day`; the button then reads "Saved".
  - Source: `WordOfTheDayResult.tsx`, `words/components/SaveWordButton.tsx`.
- **WORD-OF-THE-DAY-FR-05**: Lets the learner write a sentence with the word and get feedback, which is not saved.
  - Status: Built.
  - Acceptance: "Check my sentence" shows one verdict ("Well used", "Almost there" or "Try again") and a corrected sentence.
  - Source: `components/results/PracticeBox.tsx`, `actions/practice.ts`.
- **WORD-OF-THE-DAY-FR-06**: Keeps past words and lets the learner reopen one; shows the last seven days.
  - Status: Built.
  - Acceptance: "Past words: do you remember them? ({n})" lists earlier words with "Open"; "Last 7 days" marks the days with a word.
  - Source: `components/results/PastWords.tsx`, `components/results/WeekProgress.tsx`, `lib/progress.ts`.
- **WORD-OF-THE-DAY-FR-07**: Uses the learner's own date for "today", within two days of the server date.
  - Status: Built.
  - Acceptance: a date sent by the browser more than two days away from the server date is replaced by the server date.
  - Source: `actions/generate.ts` (`MAX_DATE_DRIFT_MS`).
- **WORD-OF-THE-DAY-FR-08**: Uses the saved pair for the languages, and does not use the browser's values.
  - Status: Built.
  - Acceptance: the word's language is the pair's target language even when the form shows another.
  - Source: `actions/generate.ts` (`getChosenLanguagePairForCurrentUser`).
- **WORD-OF-THE-DAY-FR-09**: Avoids repeating recent words.
  - Status: Built.
  - Acceptance: the model receives up to 60 past words in the same language as "Words already given".
  - Source: `actions/generate.ts` (`AVOID_LIMIT`).
- **WORD-OF-THE-DAY-FR-10**: Labels the output as AI-generated and says what goes to the model.
  - Status: Built.
  - Acceptance: the note and the dictionary line are shown as quoted in flow.md.
  - Source: `WordOfTheDayPage.tsx`, `WordOfTheDayResult.tsx`.

## Non-functional

- **WORD-OF-THE-DAY-FR-NFR-01** (accessibility): The word and example have language attributes; disclosures are native; status notices use `role="status"`.
  - Status: Partial. Language attributes and native disclosures: Built. Screen-reader run: Unknown (not run).
  - Source: `WordOfTheDayResult.tsx`, `WordOfTheDayPage.tsx`.
- **WORD-OF-THE-DAY-FR-NFR-02** (retention): Words are kept for 90 days in the daily store.
  - Status: Built.
  - Source: `lib/daily-store.ts` (`KEEP_DAYS`).
- **WORD-OF-THE-DAY-FR-NFR-03** (privacy): The pair, the date, the special request, the past words and the learner's practice sentence go to the model.
  - Status: Built (notice). Review under `eu-compliance-review`: Unknown.
  - Source: `actions/generate.ts`, `actions/practice.ts`, `WordOfTheDayPage.tsx`.

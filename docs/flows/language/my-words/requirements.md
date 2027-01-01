# My Words: requirements

Status meanings: **Built** (code does it), **Partial**, **Not built**, **Unknown** (checked by reading only).

## Functional

- **MY-WORDS-FR-01**: Lists saved words for the chosen target language only.
  - Status: Built.
  - Acceptance: with words in two languages, only the chosen language's words appear in the list and counts.
  - Source: `webui/src/features/linguistic/words/components/MyWordsPage.tsx` (`mine` filter).
- **MY-WORDS-FR-02**: Shows how many words are ready to review now and starts a round of up to 15.
  - Status: Built.
  - Acceptance: "Review {n}" shows n = min(ready, 15); a round has at most 15 cards.
  - Source: `words/lib/schedule.ts` (`countWords`), `words/lib/words.ts` (`dueWords`), `MyWordsPage.tsx` (`REVIEW_ROUND`).
- **MY-WORDS-FR-03**: Schedules each word by memory stage: correct moves it later, a miss makes it due again at once.
  - Status: Built.
  - Acceptance: after "I knew it" on a new word, its due time is one day later; after "Not yet" it is due now.
  - Source: `webui/src/features/learning/memory-questions/lib/review.ts` (`applyAnswer`), `words/lib/words.ts` (`answerWord`).
- **MY-WORDS-FR-04**: Adds a word at most once per language and text, keeping its history.
  - Status: Built.
  - Acceptance: saving the same word twice leaves one entry with its stage unchanged.
  - Source: `words/lib/words.ts` (`wordKey`, `addWords`).
- **MY-WORDS-FR-05**: Removes a word and lets the learner undo it straight away.
  - Status: Built.
  - Acceptance: after removing, the toast "Removed "{word}"" offers Undo, and Undo brings the word back with its stage.
  - Source: `MyWordsPage.tsx` (`remove`), `words/actions/words.ts` (`removeWordAction`, `restoreWordAction`).
- **MY-WORDS-FR-06**: Filters the list by text, meaning or reading.
  - Status: Built.
  - Acceptance: typing text in "Search my words" shows only matching rows; with no match, the line "No word matches “{query}”." is shown.
  - Source: `MyWordsPage.tsx` (`matches`).
- **MY-WORDS-FR-07**: Shows a clear empty state when nothing is saved, with links to try the tools that save words.
  - Status: Built.
  - Acceptance: with no words, "No {language} words saved yet" shows "Get today's word" and "Sentence of the day".
  - Source: `MyWordsPage.tsx`.
- **MY-WORDS-FR-08**: Limits the saved list to 2000 words.
  - Status: Built.
  - Acceptance: adding one word beyond `WORDS_MAX` (2000) fails with "You can keep up to {WORDS_MAX} words. Remove some you know well first."
  - Source: `words/lib/words.ts` (`addWords`), `words/types.ts` (`WORDS_MAX`).
- **MY-WORDS-FR-09**: Records one activity entry per answered card, once per day.
  - Status: Built.
  - Acceptance: answering two cards on one day adds one activity entry labelled "Word review".
  - Source: `words/actions/words.ts` (`answerWordAction`).
- **MY-WORDS-FR-10**: Asks the learner to choose a pair before showing the list.
  - Status: Built.
  - Acceptance: with no pair, no list is shown and the pair bar offers "Choose a pair".
  - Source: `MyWordsPage.tsx` (`chosen`), `language-profiles/components/ToolLanguagePair.tsx`.

## Non-functional

- **MY-WORDS-FR-NFR-01** (accessibility): Icon-only buttons have labels; status text uses `role="status"`.
  - Status: Partial. Labels: Built. Screen-reader order of the round: Unknown (not run).
  - Source: `MyWordsPage.tsx`, `ReviewRound.tsx`, `features/voice/components/ListenButton.tsx`.
- **MY-WORDS-FR-NFR-02** (retention): No automatic deletion; the 2000-word limit is the only cap.
  - Status: Built.
  - Source: `words/types.ts`, `words/lib/words.ts`.
- **MY-WORDS-FR-NFR-03** (privacy): Saved words are personal data in the learner's own store; no model call is made here.
  - Status: Built. Review under `eu-compliance-review`: Unknown.
  - Source: `words/lib/words-store.ts`.
- **MY-WORDS-FR-NFR-04** (performance): The list shows 50 rows at a time ("Show more" adds 50).
  - Status: Built.
  - Source: `MyWordsPage.tsx` (`PAGE_SIZE`).

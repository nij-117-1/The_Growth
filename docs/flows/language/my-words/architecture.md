# My Words: architecture

See `README.md`. Platform context: `../../../webui/architecture.md`.

## Parts

- **Page (server)**: `webui/src/app/(authenticated)/linguistic/words/page.tsx`. Loads the saved words for the signed-in user and passes them, with the server time (`asOf`), to the page component.
- **Page component (client)**: `features/linguistic/words/components/MyWordsPage.tsx`. Holds the list, search, the review round and the remove and undo actions.
- **Review round (client)**: `features/linguistic/words/components/ReviewRound.tsx`. Shows one card at a time, records each answer, and shows the round's summary.
- **Save button (client)**: `features/linguistic/words/components/SaveWordButton.tsx`. Used by other tools to add a word.
- **Server actions**: `features/linguistic/words/actions/words.ts`: `listWordsAction`, `addWordsAction`, `removeWordAction`, `restoreWordAction`, `answerWordAction`. Each returns `{ ok, data }` or `{ ok: false, error }`.
- **Store (server)**: `features/linguistic/words/lib/words-store.ts`. Reads and writes the user's list as one file, under a lock.
- **Rules (pure)**: `lib/words.ts` (key, read, add, answer, due list) and `lib/schedule.ts` (labels, counts, list order, memory stage).
- **Review schedule**: `features/learning/memory-questions/lib/review.ts`. The same Leitner-box schedule used by the memory question bank. Its intervals are in `data.md`.
- **Types**: `features/linguistic/words/types.ts` (the saved word schema; the limit of 2000 words; the round size of 15; the source list).
- **Activity log**: `features/practice/communication/log.ts` (`logDone`), called by `answerWordAction`.

## Server and browser split, and why it matters

- The whole list is read on the server and sent to the page. Changes (add, remove, answer) go to the server and return the new list, so the page always shows what is stored.
- The browser does the timing display and the order of the list. It uses the server time sent with the page and updates the clock after each answer.
- Removing a word does not delete its history from the browser; the Undo action restores the word with its history (`restoreWordAction`).

## Request path

```
Page (server) → getWordsForCurrentUser → MyWordsPage (browser)
Review: Review N → round built from due words (up to 15) → Show answer → I knew it / Not yet
        → answerWordAction → answerWord (schedule) → store → new list → log entry
Remove: trash icon → removeWordAction → store → toast "Removed "{word}"" with Undo → restoreWordAction
Add (from another tool): Save word → addWordsAction → addWords (skips duplicates) → store
```

## AI and external calls

- None. My Words calls no model. Its words come from other tools, which may have used a model.
- Personal data is stored (the saved words, with the learner's own corrections). **eu-compliance-review applies** to storage and retention.

## Connections to other apps

- Filled by: Word of the Day (`../word-of-the-day/`), Sentence of the Day (`../sentence-of-the-day/`), Everyday Phrases (`../everyday-phrases/`), Sounds and Script (`../sounds-and-script/`), Daily Language Lesson (`../daily-language-lesson/`), Sentence Patterns (`../sentence-patterns/`) and the mistake log of the other tools.
- Opened by: the hub's "Review {n} due" card and the "Saved" button's link.

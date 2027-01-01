# Word of the Day: architecture

See `README.md`. Platform context: `../../../webui/architecture.md`.

## Parts

- **Page (server)**: `webui/src/app/(authenticated)/linguistic/word-of-the-day/page.tsx`. Loads up to the saved past words (errors are logged and an empty list is used) and renders the client page.
- **Page component (client)**: `features/linguistic/word-of-the-day/components/pages/WordOfTheDayPage.tsx`. Holds the form (saved in the browser), the request, the day check, and the opened word. Uses the shared explainer shell and form parts.
- **Result (client)**: `components/results/WordOfTheDayResult.tsx` (the word and its parts), `WordExample.tsx` (the sample shown when there is no word), `PastWords.tsx` (earlier words), `WeekProgress.tsx` (the seven-day strip), `OptionsDisclosure.tsx` (the options), `PracticeBox.tsx` (Now you use it).
- **Server actions**: `features/linguistic/word-of-the-day/actions/generate.ts` (`wotdGenerateAction`: finds or makes today's word) and `actions/practice.ts` (`wotdPracticeAction`: judges a sentence, saves nothing).
- **Store (server)**: `lib/daily-store.ts` (the daily file, the past words, and saving a word for a day and a settings key).
- **Rules (pure)**: `lib/format.ts` (the local date, the sections for the result, the Markdown export), `lib/progress.ts` (the seven-day strip), `lib/options.ts` (style and theme choices), `lib/errors.ts` (which error messages reach the person), `lib/prompt.ts` (the model instructions and output shape), and `types/index.ts` (the schemas).
- **Shared**: `features/linguistic/words/components/SaveWordButton.tsx`, `features/voice/components/ListenButton.tsx`, `features/learning/explainer/*` (form, draft status, result actions), `features/linguistic/language-profiles/components/ToolLanguagePair.tsx`.

## Server and browser split, and why it matters

- The date is the learner's own calendar day, sent from the browser and checked on the server (within two days of the server date). The browser sends the date, and the server uses it to find or save today's word.
- The languages, level and goal come from the saved pair on the server, never from the browser.
- The daily word is saved on the server, so the same settings return the same word across tabs and visits. The browser keeps the last form and result too.

## Request path

```
Page (server) → past words (daily store) → WordOfTheDayPage (browser)
"Show today's word" → wotdGenerateAction { options, today (browser date) }
    → pair (server) → date check → settings key (options + level)
    → saved for that day? return it
    → else: past words (up to 60 in the same language) as "already given"
         → getLlmForCurrentUser (light tier) → runStructured "create_word_of_the_day"
         → save for the day (if two requests race, the first stored word wins) → return
Now you use it → wotdPracticeAction { word, sentence } → runStructured "review_practice_sentence" → feedback (not saved)
```

## AI and external calls

- **Word** (`create_word_of_the_day`, light model tier, temperature 0.7): sends today's date, the pair's languages, the style and theme (or the fixed "Random" instruction text in `actions/generate.ts` when random), level, goal, up to 60 words already given (to avoid repeats), and the special request. Returns the word, reading, pronunciation, meaning, translation, example with translation, vibe, morphology, history, and synonyms. The modern-usage field is set to empty text by the app.
- **Feedback** (`wotdPracticeAction`, light tier, temperature 0.2): sends the target language, native language, the word, and the learner's sentence (up to 300 characters). Returns two or three short sentences of feedback, a corrected sentence, and a verdict (correct, almost, or try again). Not saved.
- **Failure**: the form shows the readable message (for example, a missing AI setup message, or "Something went wrong. Please try again."). In the practice box, a failed check shows "Could not reach the server. Your sentence is kept; try again." when the call fails in the browser.
- **Labelling**: the result says "AI-generated. Check anything important in a dictionary." The form note lists what the model receives.
- **eu-compliance-review applies**: the pair, the date, the special request and the learner's sentence go to the model; past words are stored.

## Connections to other apps

- Saved words go to My Words (`../my-words/`).
- Reads the learner's saved pair; every Linguistic tool shares it.
- The "Last 7 days" strip uses only this app's own stored words.

# Sentence of the Day: architecture

See `README.md`. Platform context: `../../../webui/architecture.md`.

## Parts

- **Page (server)**: `webui/src/app/(authenticated)/linguistic/sentence-of-the-day/page.tsx`. Loads the earlier sentences (errors are logged and an empty list is used) and renders the client page.
- **Page component (client)**: `features/linguistic/sentence-of-the-day/components/pages/SentenceOfTheDayPage.tsx`. Holds the form (saved in the browser), the request, the opened earlier sentence, and the practice mark. Uses the shared explainer shell and the level follower.
- **Result (client)**: `components/results/SentenceOfTheDayResult.tsx` (the three stages), `RecallPractice.tsx` (the typed check), `SentenceHistory.tsx` (earlier sentences), `PracticeWeek.tsx` (the seven-day strip).
- **Server actions**: `actions/generate.ts` (`sentenceOfTheDayAction`: finds or makes today's sentence) and `actions/practise.ts` (`markSentencePractisedAction`: marks one as said from memory).
- **Store (server)**: `lib/history.ts` (stored sentences per user, the key per day and choices, and the practice mark).
- **Rules (pure)**: `lib/recall.ts` (the typed check, word by word), `lib/progress.ts` (the seven-day strip), `lib/format.ts` (the local date, the day rule, the Markdown export), `lib/options.ts` (Situation and Level labels), `lib/prompt.ts` (model instructions and output), `types/index.ts` (schemas).
- **Shared**: `features/linguistic/words/components/SaveWordButton.tsx`, `features/voice/components/ListenButton.tsx`, `features/linguistic/language-profiles/hooks/useFollowLevel.ts` and `lib/levels.ts` (the level choice follows the pair's level), and `features/learning/explainer/*` (form, draft status, result actions).

## Server and browser split, and why it matters

- The sentence is made and stored on the server. The browser keeps the last form and result too, and shows an earlier sentence from the list without a call.
- The date is the learner's own calendar day, sent from the browser and checked on the server (within two days of the server date).
- The recall check runs in the browser and is not sent to the model or saved.
- The practice mark is saved on the server and is kept once per sentence (the first mark stays).

## Request path

```
Page (server) → earlier sentences (history) → SentenceOfTheDayPage (browser)
"Get today's sentence" → sentenceOfTheDayAction { options, today (browser date) }
    → pair (server) → date check → key (day, languages, situation, level)
    → stored for that key? return it
    → else: up to 30 earlier sentences in the same language as "Sentences already given"
         → getLlmForCurrentUser (light tier) → runStructured "create_sentence_of_the_day"
         → store (if another request stored the same key first, that one wins) → return
Say it from memory → typed text checked in browser (recall.ts) → nothing sent
Mark as practised → markSentencePractisedAction { date, sentence, today } → mark saved once
```

## AI and external calls

- **Sentence** (`create_sentence_of_the_day`, light tier, temperature 0.7): sends today's date, the pair's languages, the situation and level (or the fixed "Random" instruction text in `actions/generate.ts`), a seed made from the date and the target language, the learner's goal, and up to 30 earlier sentences in the same language. Returns the sentence, pronunciation, literal translation, natural translation, grammar highlight, cultural context, and substitution options (each a sentence with a meaning). Saved per key.
- **Failure**: the form shows "Could not get a sentence. Check your AI settings and try again." for a model error; an invalid option set shows "Those options are not valid. Reset the form and try again.". The practice mark shows "Could not save your progress. Try again."
- **Labelling**: the result meta line shows "AI-generated"; the form note lists what goes to the model.
- **eu-compliance-review applies**: the pair, the date, the choices and the goal go to the model; sentences and practice marks are stored.

## Connections to other apps

- Saved sentences go to My Words (`../my-words/`).
- Practice marks are counted only in this app's strip.
- The level follower reads the pair's level (language profiles); it does not change other tools.

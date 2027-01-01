# Daily Language Lesson: architecture

See `README.md` for what the app is. Platform context: `../../../webui/architecture.md`.

## Parts

- **Page (server)**: `webui/src/app/(authenticated)/linguistic/today/page.tsx`. Reads the chosen pair, the saved words and the learner memory, picks the next place, and passes them to the session component. Sets `force-dynamic`.
- **Linguistic layout (server)**: `webui/src/app/(authenticated)/linguistic/layout.tsx`. Loads the pair once for every Linguistic page, wraps the page in the area shell, and provides the pair to the client through `LanguagePairProvider`. It also renders `AskAssistant` on every Linguistic page.
- **Session (client)**: `features/linguistic/today/components/TodaySession.tsx`. Holds the state machine (start, review, learn, use, done), saves it in the browser, and calls the server when a step needs the model or when progress is recorded.
- **Step components (client)**: `LearnStep.tsx` (phrases), `SceneStep.tsx` (role-play), `WrapUp.tsx` (summary), `SayItBack.tsx` (record and play back a phrase in the browser), and `SessionTrack.tsx` (the three stations).
- **Review step (client, shared)**: `features/linguistic/words/components/ReviewRound.tsx`. Same round as My Words.
- **Server actions**: `features/linguistic/today/actions/today.ts`: `todayLessonAction`, `todayOpeningAction`, `todayReplyAction`.
- **Pure rules**: `features/linguistic/today/lib/session.ts` (place choice, step order, session expiry, step outcomes, mistake check) and `lib/schemas.ts` (the shapes the model must return).
- **Shared engine**: `features/linguistic/shared/run.ts` (one way to call the model; adds the pair, level and goal), `shared/cache.ts` (keeps a generated lesson per user), `shared/places.ts` (the twelve places).
- **Learner memory**: `features/linguistic/memory/store.ts` and `memory/actions.ts` (records mistakes and practice). `memory/memory.ts` keeps the rules (counts, limits).
- **Saved words**: `features/linguistic/words/lib/words-store.ts`, `lib/words.ts` (add, due list, answer), and the schedule from `features/learning/memory-questions/lib/review.ts`.
- **Phrase row**: `features/linguistic/assistant/components/PhraseRow.tsx`, which shows one phrase with listen and save. Its data shape is `PhraseSchema` in `assistant/lib/ask.ts`.

## Server and browser split, and why it matters

- The browser keeps the session (which step, which phrases, which turns) so a refresh does not lose the place. It is not stored on the server.
- The server keeps what must last: the generated lesson (per user, so the same place gives the same lesson), mistakes and corrections (added to My Words), practice records, and the saved words.
- Languages, level and goal are read on the server from the saved pair (`getEnginePair`). The browser sends only the place id, the phrases, the scene setting, the short transcript and the learner's answer.

## Request path

```
Page (server) → reads pair, due words, memory → TodaySession (browser)
Learn step: Show me the phrases → todayLessonAction → engineAction → pair → cachedContent
            → (if not saved) runEngine → model tool "teach_phrases" → save lesson → back to browser
Use step:   Start the scene → todayOpeningAction → runEngine "open_scene" → first line
            Send → todayReplyAction → runEngine "answer_in_scene" → if wrong, recordMistake
                   → My Words gets the correction → reply shown
Done:       recordPracticeAction → memory practice entry + activity log entry
```

## AI and external calls

- **Lesson** (`teach_phrases`): sends the target and native language, level, goal, the place title and what the learner can do there, and up to five recent mistake forms. Returns an intro and three to five phrases. Saved per user in the `linguistic-today` store (see data.md). Cached answers are not sent again.
- **Scene opening** (`open_scene`): sends the place and the phrases just learned. Returns a setting (in the native language) and one line in the target language.
- **Scene reply** (`answer_in_scene`): sends the place, the setting, the last turns (up to six lines) and the learner's message (up to 300 characters). Returns feedback, whether the message is correct, a corrected version with reading, and the reply line. Not saved as a whole; only the mistake is saved.
- Failure on the page: a lesson or scene error shows an error box with "Try again" (lesson and opening) or "Send" retry (reply). The text is the readable error from the server, or "Could not reach the server. Try again." when the call fails in the browser. Any other server error shows "Something went wrong. Please try again."
- What the person sees: every generated line is labelled AI-generated on the page.
- The session's start card states that the pair, level, goal, recent mistakes and scene answers go to the AI model.
- **eu-compliance-review applies**: personal data (the learner's answers and mistakes) goes to the model and is stored.

## Connections to other apps

- Reads: **My Words** (due words, and it writes corrections into it), **Everyday Phrases** (memory of places practised, and the "More for" link), **Language Roleplay** (the longer conversation link).
- Writes: the memory practice entry (activity `trainer`) that Everyday Phrases and the places count read.
- Read by: the hub's "Start here" cards (`HubNextSteps.tsx`).

# Sentence Patterns: architecture

See `README.md`. Platform context: `../../../webui/architecture.md`.

## Parts

- **Page (server)**: `webui/src/app/(authenticated)/linguistic/patterns/page.tsx`. Sets the title and renders the client page. No data is read on the server.
- **Page component (client)**: `features/linguistic/patterns/components/PatternPage.tsx`. Holds the topic form, the starter buttons, the pattern card, the examples, and the request state. Uses the shared explainer shell (`features/learning/explainer/components/ExplainerPageShell.tsx`), form actions, and the saved form.
- **Drill (client)**: `components/DrillRound.tsx`. One cue at a time; checks typed answers in the browser; asks the model on request; records mistakes and the finished practice.
- **Server actions**: `features/linguistic/patterns/actions/pattern.ts`: `getPatternAction` (makes or loads the pattern) and `checkDrillAction` (judges one typed sentence).
- **Schemas**: `lib/schema.ts` (form, model output, result, and the judge's input and output), `lib/starters.ts` (five starter topics), `lib/answer.ts` (`normalizeAnswer`, `matchesAnswer`: the code check).
- **Shared**: `features/linguistic/shared/run.ts` (model call), `shared/cache.ts` (keeps the pattern per user), `features/linguistic/memory/actions.ts` (mistakes and practice), `features/voice/components/ListenButton.tsx`, and `features/learning/explainer/hooks/usePersistedForm.ts` (keeps the form and last result in the browser).

## Server and browser split, and why it matters

- Making a pattern and judging a typed sentence call the model on the server. The browser never calls the model.
- The code check (`matchesAnswer`) runs in the browser, so most answers need no model call and no wait.
- The saved pattern is kept per user on the server, and the last form and result are also kept in the browser. A returning learner sees the same pattern for the same topic until they ask for a different one.

## Request path

```
Form (browser) → Show pattern / starter → getPatternAction { topic, fresh: false }
    → pair (server) → cachedContent "linguistic-patterns" (key: target, native, level, topic)
    → saved? return; else runEngine → model tool "teach_sentence_pattern" → save → browser
Drill: typed answer → matchesAnswer (browser)
    → match → "Correct."
    → no match → "Check my version" → checkDrillAction → runEngine "judge_sentence" (temperature 0)
        → verdict; wrong → recordMistakeAction
    → "Show answer" → shows the accepted answer; recordMistakeAction
    → last cue → recordPracticeAction (activity "patterns")
"Give me a different pattern" → getPatternAction { fresh: true } → new pattern (temperature 0.9)
```

## AI and external calls

- **Pattern** (`teach_sentence_pattern`): sends the target and native language, level, goal (from the saved pair) and the learner's topic (or "Choose a useful everyday pattern" when empty). Returns the pattern, its reading, meaning, explanation, three examples with reading and translation, and six drills (cue, word, word reading and meaning, accepted answers, reading). Temperature 0.4 (0.9 for a fresh one). Saved per user.
- **Judge** (`judge_sentence`): sends the pattern, the cue, the first accepted answer, and the learner's typed sentence. Returns feedback, whether it is correct, the corrected sentence and its reading. Temperature 0; uses the light model tier. Not saved.
- **Failure**: the form shows the error under the actions (`FormActions`). In the drill, an error in "Check my version" shows the message in an alert; the learner's text is kept.
- **Labelling**: the pattern and examples carry "AI-generated. Check anything important with a teacher or dictionary."
- **eu-compliance-review applies**: the pair, level, goal and the typed topic and answers go to the model; the pattern and mistakes are stored.

## Connections to other apps

- Mistakes are written to the learner memory (activity `patterns`) and the accepted sentence is added to My Words as a saved word (source `mistake`; see `../my-words/`).
- Practice (activity `patterns`) is counted in the shared memory.
- Starter topics are the same request as typing the topic.

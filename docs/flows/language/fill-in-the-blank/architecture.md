# Fill in the Blank: architecture

This file describes the parts of the app, which side runs what, how a request travels, and how the AI calls work. For the steps a person takes, see [flow.md](flow.md). For the saved records, see [data.md](data.md).

## The parts

Paths are relative to `webui/src/`.

- **Route page**: `app/(authenticated)/linguistic/language-tester/fib/page.tsx`. A server component. It sets the metadata title "Fill in the Blank | Linguistic", the page title, and renders `FibPage`.
- **Page component**: `features/linguistic/language-tester/components/pages/FibPage.tsx`. A client component. It builds the form defaults, runs the draft hook, and chooses between the result panel and the empty state.
- **Shared form shell**: `features/linguistic/language-tester/components/TesterLayout.tsx`. Lays out the settings form and the result panel for all three Language Quiz tools. It uses `ExplainerPageShell`, `DraftStatus`, `FormActions`, and the field components from `features/learning/explainer/components/`.
- **Result pieces**: `features/linguistic/language-tester/components/TesterParts.tsx`. `ResultHeader` (the pair, the level, the AI label, Copy, Download, Regenerate, and the stale-pair notice) and `TesterEmpty` (the empty state with its example buttons).
- **Quiz**: `features/linguistic/language-tester/components/quiz/FibQuiz.tsx`. Holds the sentence cards, the check logic, the hints, the summary card, and the bottom bar. It decides which sentence is on screen on phones.
- **Phone navigation**: `features/linguistic/language-tester/components/quiz/QuizNav.tsx`. Numbered buttons for each sentence, shown below the `md` breakpoint, and `showOnPhone`, which scrolls the target into view.
- **Score history**: `components/quiz/ScoreTrail.tsx` exists, but this page does not use it. It belongs to the multiple-choice test.
- **Draft and request hook**: `features/linguistic/language-tester/hooks/useTester.ts`. Combines the saved form (`usePersistedForm`), the generate request (`useToolRequest`), the language pair, and the update, submit, reset, and clear functions.
- **Sentence helpers**: `lib/fib-progress.ts`. Pure functions: `splitAtBlank`, `letterHint`, `letterCount`, `isDoneEntry`, `isCorrectEntry`, and `summarise`.
- **Text helpers**: `lib/text.ts`. `plain` (removes Markdown marks), `isExactAnswer` (the exact-match rule), and `fillBlank` (puts the word into the gap).
- **Mistake record builder**: `lib/mistakes.ts`. `fibMistake` builds the saved record from a question and the typed answer.
- **Remember helper**: `lib/remember.ts`. Sends each mistake to `recordMistakeAction`. Errors are logged and never shown to the person.
- **Export**: `lib/export.ts`. `fibMarkdown` builds the Markdown for Copy and Download.
- **Server generation**: `lib/generate.ts`, marked `server-only`. `generateTester` runs one structured model call. `asResult` turns a thrown error into an error result the browser can show.
- **Prompts and schemas**: `lib/signatures.ts`. `FIB_INSTRUCTIONS` and `fibSchema(count)` for generation. `EVALUATION_INSTRUCTIONS`, `evaluationSchema`, and `EVALUATION_ORDER` for grading.
- **Input check**: `lib/input.ts`. `parseOrThrow` validates an action's input with zod and throws a message written for the person.
- **Option lists**: `lib/options.ts`. The situation presets, the "About you" presets, the level labels, and `directionLabel` (used by the challenge, not this page).
- **Schemas and types**: `types/index.ts`. `FibFormSchema`, `FibResultSchema`, `FibQuestionSchema`, `FibAnswerSchema`, `EvaluationSchema`, `EvaluationRequestSchema`, and `ANSWER_MAX` (500).
- **Server actions**: `features/linguistic/language-tester/actions/fib.ts`, marked `"use server"`. `fibGenerateAction` and `fibEvaluateAction`. Both return `ActionResult` values rather than throwing.
- **Learner memory**: `features/linguistic/memory/`. `actions.ts` (`recordMistakeAction`, marked `"use server"`), `store.ts` (`recordMistake`, server-only), `memory.ts` (`addMistake`, pure), `types.ts` (`MistakeSchema`, `NewMistakeSchema`).
- **My Words**: `features/linguistic/words/`. `lib/words-store.ts` (server-only storage), `lib/words.ts` (`addWords`, pure), `types.ts` (`NewWordSchema`, `SavedWordSchema`).
- **Language profiles**: `features/linguistic/language-profiles/`. `lib/profiles-store.ts` (server-only read of the chosen pair), `components/LanguagePairProvider.tsx` (passes the pair to client components), `components/ToolLanguagePair.tsx` and `components/ActiveLanguageNotice.tsx` (the pair notice), `hooks/useFollowLevel.ts` (applies the saved level to this form).
- **Shared engine wrapper**: `features/linguistic/shared/run.ts`. `engineAction` wraps the memory save so that a readable message is returned and other errors are logged.
- **Voice**: `features/voice/` supplies `VoiceInput` (the answer field) and `ListenButton` (the read-aloud button on each sentence).
- **Navigation**: `features/navigation/lib/app-categories.ts`, `page-descriptions.ts`; `features/linguistic/lib/language-tester-tools.ts` (the hub tile); `features/linguistic/lib/linguistic-sections.ts` (the hub section).

## Server and browser split

Most of the app runs in the browser. Three things must run on the server, and the split matters for trust and privacy.

- **Generation and grading** run in the server actions, because the model key and model calls stay on the server. The browser sends the form values or the answer; the server adds the native language, the target language, the level from the saved profile, and the learner's goal. The browser cannot change those.
- **Saving mistakes** runs on the server. The owner comes from the signed-in session, never from the browser. The target language used for the record also comes from the server's saved profile.
- **The exact-match check** runs in the browser. A typed answer that equals the correct word is accepted without any server call or model call. This keeps exact answers fast and keeps them out of the model.

The browser also holds the draft (the form, the last result, and the progress) in this device's local storage. The draft is never sent to the server. Refreshing keeps it; another browser does not see it.

The browser does one check before saving a mistake: it saves only when the result's target language matches the language pair currently selected in the browser. The server applies the same rule from its own saved profile when it writes.

## Request paths

Generate a set:

```
Browser (FibPage form, Start practice)
  → fibGenerateAction (server action)
  → validates the form with FibFormSchema
  → reads the chosen language pair on the server
  → generateTester → getLlmForCurrentUser (light tier)
  → runStructured: one forced tool call, write_fill_in_the_blank
  → returns the sentences, with a seed as id
  → browser saves them as the result in the draft
```

Check an answer that is not an exact match:

```
Browser (FibCard, Enter or Check)
  → isExactAnswer? yes → mark correct in the browser. Stop.
  → no → fibEvaluateAction (server action)
       → validates EvaluationRequestSchema
       → reads the learner's level from the saved pair
       → generateTester → grade_answer tool call
       → returns the grade (is_correct is set to true only when status is "correct")
  → browser shows the grade
  → wrong grade, no grade on screen before this check, same target language?
       → remember → recordMistakeAction → recordMistake
       → writes the learner memory file (mistake record)
       → writes the My Words file (new word, skipped if already saved)
```

Save a mistake (server side detail):

```
recordMistakeAction → engineAction("memory")
  → recordMistake: parse with NewMistakeSchema
  → updateUserData for linguistic-memory (addMistake, count goes up if already there)
  → unless the activity is "numbers": updateWordsForCurrentUser (addWords)
```

## Connections to other apps

- **Learner memory** (`features/linguistic/memory/`): this page writes mistakes there. Other pages also read mistakes (for example the today session and the assistant). This page does not read them back.
- **My Words** (`features/linguistic/words/`): this page adds words there. The My Words tool itself is in its own app folder.
- **Language profiles** (`features/linguistic/language-profiles/`): this page reads the chosen pair and the saved level, and links to the profile page to change them. It writes nothing there.
- **Multiple-choice test and translation challenge**: they share `TesterLayout`, `TesterParts`, `useTester`, the options and the export pattern. They do not share the quiz, the progress shape, or the saved records.
- **Explainer shell** (`features/learning/explainer/`): provides the page shell, the draft status, the form actions, the result actions, and the request hook.
- **Sessions** (`features/sessions/`): `usePersistedForm` reads `useSessionScope`. Outside a `ToolSessions` page, that is this device's local storage. This page is not inside `ToolSessions`.

## AI and external calls

Two model calls, both on the server, both with the user's model and the light tier. Both use a forced tool call, so the answer has a fixed shape that is checked with zod before it reaches the browser.

**Generating sentences**

- Runs: `fibGenerateAction` → `generateTester` → `runStructured`, with `FIB_INSTRUCTIONS`, the tool name `write_fill_in_the_blank`, and temperature 0.8.
- Sent to the model: target language, native language, CEFR level, number of sentences, situation, "About you", the learner's goal from the saved profile, a random seed, and the "Focus (optional)" text.
- Returned: for each sentence, `sentence` (with a gap), `correct_word`, `hint`, and `context_clue`. Each text is cleaned with `plain` before it is stored.
- Shown on failure: the message from the server action in an alert above the "Start practice" button. If the failure is unexpected, the person sees "Something went wrong. Please try again." The inputs are kept, and any earlier set stays on screen.

**Grading an answer**

- Runs: `fibEvaluateAction` → `generateTester` → `runStructured`, with `EVALUATION_INSTRUCTIONS`, the tool name `grade_answer`, and temperature 0.2.
- Sent to the model: native language, the learner's CEFR level from the saved profile, the sentence with its gap, the correct word, and the typed answer (up to 500 characters).
- Returned: `feedback`, `improvement_tip`, `is_correct`, and `status` (`correct`, `typo`, or `incorrect`). A `typo` is never counted as correct.
- Shown on failure: the server's message, or "Could not check your answer. It is still here, so try again." The typed answer is kept.

**What the person sees**

- Generated sets are labelled "AI-generated, so it can be wrong" in the result header.
- Grades are labelled "Correct", "Almost. Fix it and check again.", or "Not quite. Try again.", with the model's feedback and tip below.
- The form tells the person what leaves the browser (see `flow.md`).

eu-compliance-review applies. The page sends personal text (the learner's goal, the "About you" text, the focus text, and typed answers) to a model, and saves mistakes for each learner.

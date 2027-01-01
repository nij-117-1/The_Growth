# Language Quiz: architecture

This file lists the parts of the app, the server and browser split, the request path, the links to other apps, and the AI call. For the pages and their states see `flow.md`. For the stored records see `data.md`. For the structure of the whole web app, see `../../../webui/architecture.md`.

## The parts

Route and page:

- **Route page**: `webui/src/app/(authenticated)/linguistic/language-tester/page.tsx`. A server component. It sets the browser title and metadata, then renders the client page. The route group `(authenticated)` is not part of the URL.
- **Roleplay redirect page**: `webui/src/app/(authenticated)/linguistic/language-tester/roleplay/page.tsx`. A server page that redirects to `/linguistic/roleplay`.

Client components (`webui/src/features/linguistic/language-tester/components/`):

- **LanguageTesterPage** (`pages/LanguageTesterPage.tsx`): the client page. It owns the form, the empty state with its sample question, the score history, and the result panel.
- **TesterLayout** (`TesterLayout.tsx`): the form fields and the page shell that the three testers share. It passes the result panel to the shared page shell.
- **AssessmentQuiz** (`quiz/AssessmentQuiz.tsx`): answering, checking, retrying, and the next-step box. It saves answers through a callback.
- **QuizNav** (`quiz/QuizNav.tsx`): the numbered question buttons shown on small screens, and the helper that scrolls a question into view.
- **ScoreTrail** (`quiz/ScoreTrail.tsx`): the "Past scores" list and its two-tap clear.
- **ResultHeader** (`TesterParts.tsx`): the pair, level, AI label, Copy, Download, Regenerate, and the warning when the pair has changed since the test was made.

Shared page shell and form pieces (`webui/src/features/learning/explainer/`):

- **ExplainerPageShell** (`components/ExplainerPageShell.tsx`): the two-column desktop layout, the two-page phone layout, the busy notice with "Stop waiting", and the draft placement.
- **DraftStatus** (`components/DraftStatus.tsx`): the save status and the reset and clear controls.
- **FormActions** (`components/FormActions.tsx`): the error alert and the Start button.
- **OptionalFields** (`components/OptionalFields.tsx`): the "More options" group.
- **usePersistedForm** and **usePersistedState** (`hooks/`): save the form and the result, and save the score list, in browser storage.

Hook and actions:

- **useTester** (`hooks/useTester.ts`): joins the saved form, the generate request, and the saved result. It also gives the result a key, so a later change is applied only to the same test.
- **assessmentGenerateAction** (`actions/assessment.ts`): a Server Action, marked `"use server"`. It validates the form, reads the saved pair, generates the test, shuffles the options, and returns the result.
- **Memory actions** (`webui/src/features/linguistic/memory/actions.ts`): `recordMistakeAction`, a Server Action that writes a mistake to learner memory and adds the word to My Words.

Library files used by the quiz (`webui/src/features/linguistic/language-tester/lib/`):

- **generate.ts**: server-only. `generateTester` calls the model through one forced tool call. `asResult` turns a thrown error into a returned message.
- **signatures.ts**: the instructions for the test and the output schema (`ASSESSMENT_INSTRUCTIONS`, `assessmentSchema`).
- **input.ts**: `parseOrThrow`, which checks the action's input with zod.
- **scores.ts**: `scoreOf`, `nextStep`, `parseScores`, and `upsertScore`. These are pure functions for the score, the next step, the stored list, and its limit of 10.
- **mistakes.ts**: `mcqMistakes` turns each wrong answer into a mistake record.
- **remember.ts**: `remember` sends the mistakes to `recordMistakeAction` one by one. A failed save is logged and does not stop the quiz.
- **options.ts**: the lists for the situation, the "About you" choices, and the CEFR levels.
- **export.ts**: `assessmentMarkdown`, which builds the Markdown for Copy and Download.
- **types/index.ts**: the zod schemas for the form, the test, the question, and the progress.

Shared across the Linguistic area:

- **Language profiles** (`webui/src/features/linguistic/language-profiles/`): `profiles-store.ts` reads the chosen pair, level, and goal on the server. `ToolLanguagePair`, `ActiveLanguageNotice`, and `useFollowLevel` show the pair and keep the level in step with the saved profile.
- **Learner memory** (`webui/src/features/linguistic/memory/`): `store.ts` and `memory.ts` hold the mistake records for the current target language.
- **My Words** (`webui/src/features/linguistic/words/`): `lib/words-store.ts` and `lib/words.ts` (`addWords`) hold the saved words.
- **Shared engine helpers** (`webui/src/features/linguistic/shared/run.ts`): `engineAction` wraps the memory actions. The quiz's own generation does not use it.
- **Session scope** (`webui/src/features/sessions/components/tool-sessions.tsx`): `useSessionScope` chooses the storage. This page is not inside a `ToolSessions` wrapper, so the draft and scores stay in this browser.
- **Random choice and seed** (`webui/src/lib/random-choice.ts`, `webui/src/lib/seed.ts`): the "Random" value and the seed string for each test.

## Server and browser split

The browser does:

- Holds the form, the current test, the answers, and the score history.
- Saves the draft and the scores to browser storage.
- Shows one question at a time on small screens, and moves focus for screen readers.
- Builds the Markdown for Copy and Download from the saved test.
- Asks the server to write mistakes to memory, after "Check answers".

The server does:

- Checks the form with zod.
- Reads the learner's saved pair, level, and goal from their profile. The browser never sends the languages. The form has no language fields.
- Creates the seed that makes each test different.
- Calls the model and checks its answer with zod. It retries once if the answer fails the check (`runStructured`).
- Shuffles the options, so the correct letter is not always the same.
- Writes learner memory and My Words, and keeps the model key on the server.

Why this matters: the languages come from the saved profile, so a test cannot be asked for a language the learner has not chosen. The model key and the model call never reach the browser. Memory and My Words are written under the signed-in user, so one learner cannot write to another's records.

## Request path

```
Browser: LanguageTesterPage → useTester → "Start test"
  → assessmentGenerateAction (server action)
    → validate form (AssessmentFormSchema)
    → read saved pair, level, goal (profiles-store)
    → new seed (newSeed "assessment")
    → generateTester → getLlmForCurrentUser → runStructured
        (one forced tool call "write_assessment", tier "light", temperature 0.8)
    → zod check of the model's answer (assessmentSchema)
    → shuffle options, attach id, pair, level
  → result returned → saved in draft → AssessmentQuiz shows the test

Browser: "Check answers"
  → save answers and checked flag (draft)
  → mcqMistakes → remember → recordMistakeAction (server)
      → learner memory file (namespace "linguistic-memory")
      → addWords (namespace "linguistic-words"), source "mistake"
  → scoreOf → upsertScore → Past scores (this browser only)
```

The Check step calls the server only when the test's target language matches the saved pair. Otherwise the score is still saved on this device, but nothing is written to memory or My Words.

## Connections to other apps

- **Fill in the blank** and **Translation challenge** (`/linguistic/language-tester/fib` and `/challenge`) use the same form layout, the same draft hook, and the same learner memory and My Words. Each has its own routes and actions. See `../fill-in-the-blank/README.md` and `../translation-challenge/README.md`.
- **Language Roleplay** (`/linguistic/roleplay`): the redirect target. This app does not call it.
- **Language profiles** (`/linguistic/language-profiles`): the source of the pair, level, and goal. The quiz follows the saved level when it changes.
- **My Words** (`../my-words/README.md`): receives the correct option of each wrong answer.
- **Learner memory**: the same memory file is read by other Linguistic tools. Which tools read it was not checked.
- **Activity log**: this quiz does not call the practice recorder, so its tests are not written to the activity log.

## AI and external calls

What runs on the server:

- `assessmentGenerateAction`, which calls the model once per test.
- The model is reached through `getLlmForCurrentUser` (`webui/src/features/ai/lib/llm.ts`). Its tier is `light`, and its temperature is 0.8.
- The structured call is `runStructured` (`webui/src/features/ai/lib/structured.ts`). It asks for one tool call named `write_assessment`, checks the answer with zod, and retries once on a failed check.

What user data is sent to the model:

- Target language, native language, and the learner's goal (from the saved profile).
- CEFR level, number of questions, and the situation.
- "User details" (the "About you" value). It is free text up to 500 characters, or the word "random".
- "Custom instructions" (the "Focus" value). It is free text up to 1000 characters.
- A seed string, so each run differs.

What comes back: a title, a level rationale, and the questions. Each question has an id, text, four options (A to D), the correct letter, and an explanation. The app checks that the number of questions matches the request and that each option is 1 to 500 characters.

What the person sees on failure:

- Missing model profile: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."
- Too many AI requests: "You have made many AI requests in a short time. Wait a minute and try again."
- Provider or format failure: "The AI request failed. Check your model in Settings > AI, then try again."
- The message appears above the Start button, and the form values are kept.

**eu-compliance-review applies.** The quiz sends personal data (the free-text "About you" and "Focus" values and the learner's goal) to a model. It also stores the draft, the scores, learner memory, and My Words. See `data.md` for what is kept and for how long.

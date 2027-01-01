# MCQ Generator: architecture

This file lists the parts of the MCQ Generator, how a request travels through them, and what leaves the server. For the whole web app, see `../../../webui/architecture.md`.

## Parts

- **Route page** (`webui/src/app/(authenticated)/test-yourself/mcq/page.tsx`): sets the page title "MCQ Generator", and wraps the form in the session wrapper `ToolSessions` with the tool id `practice.testing-portal.mcq` and the label "MCQ set". It is a server component that renders a client form.
- **Section layout** (`webui/src/app/(authenticated)/test-yourself/layout.tsx`): checks the person is signed in, sets the subject scope, and applies the 44-pixel touch size on tablets. Shared by every Test yourself app.
- **Form** (`webui/src/features/practice/testing-portal/components/forms/McqForm.tsx`): client component. Holds the fields, the example topics, the "Generate more" logic and the result area. It uses the shared explainer shell, draft controls and request hook.
- **Form fields and options**: `forms/MoreOptions.tsx` (folded "More options" panel), `forms/PastQuestionsField.tsx` (folded "Past Questions" box), `lib/options.ts` (the choice lists for Question Type and Difficulty).
- **Result**: `components/results/McqResult.tsx` (heading, "Generate more", copy and download, AI label) and `components/quiz/McqQuiz.tsx` (answers, score, sure-wrong summary, new set).
- **Quiz parts**: `components/quiz/McqQuestionCard.tsx` (one question, its options, explanation, confidence, retry and AI recheck), `components/quiz/StepNavigator.tsx` (question buttons and previous and next), `components/quiz/ViewModeToggle.tsx` (One by one or List), `components/quiz/InlineCode.tsx` (shows code in backticks).
- **Server action**: `webui/src/features/practice/testing-portal/actions/generateMcq.ts`. Validates the input, builds the prompt sections, calls the model, shuffles the options, validates the output.
- **Recheck action**: `actions/solveMcq.ts`, used by the "Ask AI again" button on a question card. See `../solve-an-mcq/architecture.md`.
- **Shared generation helper**: `lib/generation.ts` (server only). Holds the instructions for MCQs, the output schema (exactly the requested number of questions, options A to D, one correct letter, explanation of 10 to 600 characters), and the call to the model.
- **Past questions**: `lib/pastQuestions.ts` (splits the box into lines and keeps the last 5).
- **Shuffle**: `lib/shuffle.ts` (moves the options into a random order and moves the correct letter with them; leaves a question unshuffled when its explanation or an option names a letter, such as "Option A", because the letter would then point at the wrong option).
- **Quiz helpers**: `lib/quiz-progress.ts` (score summary, confidence labels), `lib/quiz-keys.ts` (A to D and arrow keys).
- **Saved answers hook**: `hooks/usePersistedRecord.ts`.
- **Saved draft hook**: `webui/src/features/learning/explainer/hooks/usePersistedForm.ts` (shared by all explainer tools).
- **Session storage**: `webui/src/features/sessions/` (the session list, the server session file and the browser-side stand-in).

## Server and browser split

- **Browser (client components)**: the form, the quiz, the answers, the confidence buttons and the copy and download buttons. Answers are written to the session as the person clicks.
- **Server (server actions, marked `server-only` where they read the model key)**: calling the model, checking the input, shuffling options and checking the output. The server does not store the set. The only saved data is the session file, written through the session actions.
- **Why it matters**: the model key is read only on the server. The browser never sees it. The browser sends the form values to the server action, which returns the set.

## Request path

```text
Person clicks "Generate MCQs"
  → McqForm validates the fields (zod, McqFormSchema)
  → generateMcqAction (server action)
      → safeParse the input
      → recentPastQuestions (last 5 lines of Past Questions)
      → generateStructured → getLlmForCurrentUser (complex tier by default)
      → runStructured: one forced tool call "return_mcq_questions", zod check, one retry on failure
      → shuffleOptions for each question
      → safeParse the output
  → result returned to the form
  → persisted.setResult saves the draft (form + result) to the session
  → McqResult and McqQuiz show the set
```

```text
Person clicks "Doubt the answer? Ask AI again" on a question
  → McqQuestionCard.recheckWithAI
  → solveMcqAction (server action, no image)
      → model returns reasoning and correct_option
  → card shows the solution, and a notice if the AI pick differs from the answer key
```

```text
Person clicks "Generate more"
  → McqForm.handleGenerateMore
  → current question texts are added to the Past Questions box
  → generateMcqAction runs again with the same settings
  → new questions are appended after the old ones (the old set is kept if the run fails)
```

## Connections to other apps

- **Solve an MCQ**: shares the solver action for the recheck button. The two apps keep separate saved data. See `../solve-an-mcq/README.md`.
- **Performance Grader**, **Theoretical Questions**, **Expert Answer**: use the same explainer shell, draft hook and session wrapper, but separate forms and saved keys. See the README files of those apps.
- **Sessions**: every session belongs to the signed-in person and to this tool only.
- **Navigation and redirects**: see `webui/src/features/navigation/lib/app-categories.ts` and `webui/next.config.ts`.

## AI and external calls

- **What runs on the server**: `generateMcqAction` and `solveMcqAction`, which call the AI model configured for the person (a model profile, or a shared key set by an admin). The profile is chosen by `webui/src/features/ai/lib/llm.ts`. Its tier defaults to "complex".
- **What user data is sent**: the topic, the question type, the number of questions, the difficulty, the "Preparing for" text, the custom instructions, up to the last 5 past questions, and a random entry ID (reference only, not shown to the person). For the recheck: the question text, the four options and the context text.
- **What comes back**: the questions, options, correct letter and explanation. On the recheck: reasoning and one option letter.
- **What the person sees on failure**:
  - No model profile: the message in `AiNotConfiguredError` (see README, Access).
  - Too many calls: the message in `AiRateLimitError`.
  - Any other failure: the error text from the server is shown in a red alert box under the button, and the current set is kept. For "Generate more" the text is "Couldn't add more questions." followed by the error and "Your current set is unchanged."
  - The model's answer fails the schema twice: the run fails with the error message from the helper.
- **On-screen warning**: the text above the button reads "What you enter here is sent to an AI model to create this result. Leave out personal or confidential information." (`components/AiNotice.tsx`, `AiDataNote`).
- **eu-compliance-review applies**: the app sends what the person types to an AI model, and saves the set and answers in the person's session.

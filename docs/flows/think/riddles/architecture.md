# Riddles: architecture

## The parts

- **Route page** (`webui/src/app/(authenticated)/think/riddle/page.tsx`): sets the page title and wraps the page in the sessions component with the tool id `practice.riddle`. Reads an optional session id from the address and checks its shape.
- **Sessions wrapper** (`webui/src/features/sessions/components/tool-sessions.tsx`): lets the person keep several named sessions. Holds the saved values on the server while a session is open.
- **RiddlePage** (`webui/src/features/practice/riddle/components/pages/RiddlePage.tsx`): a client component. Holds the form, the open riddle, the history, and the request states. Layout: one riddle column, and a record column when there is a record.
- **RiddleSettings** (`features/practice/riddle/components/form/RiddleSettings.tsx`): the difficulty, theme, riddle type, and thinking skill controls.
- **RiddleExample** (`features/practice/riddle/components/form/RiddleExample.tsx`): the fixed warm-up riddle and its answer.
- **RiddleResult** (`features/practice/riddle/components/results/RiddleResult.tsx`): the open riddle: text, verdict, hints, solution, the give-up control, the answer box, and the next actions.
- **RiddleHistory** (`features/practice/riddle/components/results/RiddleHistory.tsx`): the list of past riddles, with "Clear history".
- **Server actions** (`features/practice/riddle/actions/index.ts`): `generateRiddleAction`, `evaluateRiddleAction`, `riddleHintAction`.
- **Prompts** (`features/practice/riddle/lib/prompts.ts`): the instructions sent to the model for generate, evaluate, and hint.
- **Output schemas** (`features/practice/riddle/lib/schema.ts`): the fields the model must return, and the order it writes them in.
- **Types and form schema** (`features/practice/riddle/types/index.ts`): the request and response shapes and the form rules.
- **Options** (`features/practice/riddle/lib/options.ts`): the labels of the form choices.
- **History rules** (`features/practice/riddle/lib/history.ts`): archiving, the history cap, the status words, and the record counts.
- **Shared form and state hooks** (`features/learning/explainer/hooks/`): draft saving, persisted state, and request handling.
- **Shared controls** (`features/learning/explainer/components/DraftStatus.tsx`, `features/voice` for the answer box, `features/practice/components/Disclosure.tsx`).

## Server and browser split

- The model runs only on the server, with the person's AI settings.
- The browser keeps the solution in plain text. It gets the solution in the generate response, and sends it back to the server with each check and each hint. The server does not keep it. This differs from the Puzzles app, which seals the solution on the server (see `data.md`).
- The screen hides the solution until the riddle is solved or the person gives up. Hiding is a display rule. The data is still in the browser.
- The saved round and the history hold the solution. They are kept in the browser or in the person's session, depending on whether a session is open.
- The server checks the shape of each request with a schema before it calls the model.

## Request path

```
Give me a riddle / New riddle / Next riddle
  → form check (field of interest optional; types and domains must not be empty)
  → generateRiddleAction (server)
      → resolves "random" choices on the server
      → model call (light tier) with the riddle instructions
      → returns riddle text, solution, cognitive trigger, and the choices used
  → browser archives the open riddle and opens the new one

Check answer (or Enter, without Shift)
  → evaluateRiddleAction (server)
      → model call (default tier) with the riddle, the solution sent back by the browser, and the answer
      → returns correct or not, feedback, and thought redirection
  → browser adds the attempt to the riddle
      (ignored if a newer riddle has been generated)

Get a hint
  → riddleHintAction (server)
      → model call (light tier) with the riddle, its type, the solution sent back by the browser, and the hints so far
      → returns one hint
  → browser adds the hint (ignored if a newer riddle has been generated)

Give up (second tap)
  → browser shows the solution and marks the riddle as given up (no server call)
```

## Connections to other apps

- **Think hub**: links to this app from the "More practice tools" group.
- **Sessions**: this app's saved values live in the sessions store for the tool `practice.riddle`.
- **Think drills**: this app does not write to the practice log or the Think progress.

## AI and external calls

- **Generate** (`generateRiddleAction`): sent to the model: the theme (or "Not chosen: pick any theme that suits the riddle." when empty), the riddle type, the thinking skill, the difficulty, and a random variety seed. Light tier. Returns: riddle text, solution, and cognitive trigger.
- **Check** (`evaluateRiddleAction`): sent to the model: the riddle text, the correct solution, and the person's answer. Default tier. Returns: correct or not, feedback, and a thought redirection.
- **Hint** (`riddleHintAction`): sent to the model: the riddle text, its type, the solution, and the hints already given. Light tier. Returns: one hint.
- **Shown to the person**: the note under the answer box: "Your answer and this riddle are sent to your AI model to be checked."
- **What the person sees on failure**: the error message from the action, shown in an alert under the riddle or next to "Next riddle". The typed answer is kept.
- **eu-compliance-review applies**: the person's theme, choices, answers, and the riddle are sent to the AI model.

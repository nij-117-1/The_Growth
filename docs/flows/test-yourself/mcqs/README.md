# MCQ Generator (`mcqs`)

## Summary

The MCQ Generator makes a set of multiple-choice questions (MCQs: a question with four labelled options, A to D, and one correct option) on a topic the person names. The person answers the set in the app. After each answer the app shows whether it was right, and the explanation the model wrote. The person can also mark how sure they were, ask the AI to check one question, or add more questions to the set.

Short terms used in this document:

- **Set**: the list of questions from one generation run.
- **Session**: a named workspace on the server that keeps one tool's inputs and results for the signed-in account. See `../../../webui/architecture.md` for how sessions work.
- **Past questions**: questions the person has already seen. They are sent to the model so it does not repeat them.

## Where it is reached

- **Navigation board**: the Test yourself category, group "Start here", item "MCQs" (`webui/src/features/navigation/lib/app-categories.ts`, the Test yourself entry).
- **Every URL**:
  - `/test-yourself/mcq` (main page, the form and the result)
  - `/test-yourself/mcq/...` (any sub-path is passed on to the same page by the route)
- **Redirects from old addresses** (permanent, set in `webui/next.config.ts`):
  - `/practice/mcq` and `/practice/mcq/...` go to `/test-yourself/mcq`.
- **Page title** set in the browser tab: "MCQ Generator | Test yourself" (`webui/src/app/(authenticated)/test-yourself/mcq/page.tsx`).

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs**: None.
- **Modes inside the quiz** (the result page, not separate apps):
  - **One by one** (the default): one question at a time, with the previous and next buttons and the arrow keys.
  - **List**: every question on one page, with one live score.
  - Both modes share the same saved answers. The mode is chosen with the "Question view" toggle and is not saved.
- **Shared data and design**: the app uses the shared Testing Portal form and quiz components. The data is not shared with other apps, but the "Recheck with AI" check uses the same solver as Solve an MCQ (see `../solve-an-mcq/README.md`).

## Access

- The section layout (`webui/src/app/(authenticated)/test-yourself/layout.tsx`) calls `validateIdentity()`. A person who is not signed in is stopped there, before the page renders.
- The page itself calls the AI model for the signed-in person. The model must be set up first. If it is not, the person sees this message: "Add a model profile in Settings > AI, or ask an admin to configure a shared key." (`webui/src/features/ai/lib/llm.ts`, class `AiNotConfiguredError`.)
- Each person may make 30 AI calls per minute by default. The limit can be changed with the `AI_CALLS_PER_MINUTE` variable (read in `webui/src/features/ai/lib/llm.ts`). Over the limit, the person sees: "You have made many AI requests in a short time. Wait a minute and try again."

## Exits and outcomes

- **Leave the page**: the draft and the set stay in the person's session. Returning to the page shows them again.
- **New query** (phone, the button that returns to the form): goes back to the form and keeps the set.
- **New set** (after all questions are answered, two taps within 4 seconds): clears the result and returns to the form. The form values stay. The old answers are removed the next time a set is shown, because the quiz drops answers for questions that are no longer on screen.
- **Reset to defaults** (draft status control): restores the form defaults and clears the result (`resetDraft` in `usePersistedForm.ts` resets both).
- **Clear this MCQ set** (inside a session): removes the saved draft for this session only.
- **Copy** and **Download** (result actions): copy or download the set as a Markdown file named `mcq-set`.

## Open questions

- The form defaults (`DEFAULTS` in `McqForm.tsx`) set Difficulty to "advanced", while the schema default in `types/index.ts` is "intermediate". The form default is what a new person sees. Not changed here.
- Nothing was run. Every screen, string and behaviour in these documents was read from the source code and the grep checks, not tested in a browser.
- Layout at phone and tablet widths was read from class names only, not seen on a device.

## Index

- [architecture.md](architecture.md): parts of the app, request path, AI call.
- [flow.md](flow.md): the pages in order, with the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the saved records and their fields.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related apps: [Solve an MCQ](../solve-an-mcq/README.md), [Theoretical Questions](../theoretical-questions/README.md), [Expert Answer](../expert-answer/README.md), [Scoreboard](../scoreboard/README.md).

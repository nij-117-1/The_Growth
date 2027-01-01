# Adaptive Tutor: architecture

## The parts

Pages (`webui/src/app/(authenticated)/learn/adaptive-tutor/page.tsx`): a server component that renders `AdaptiveTutorRoutePage`, which sets the page title and mounts `AdaptiveTutorPage` inside `Suspense`.

Tab shell and session wrapper (`webui/src/features/learning/tutor/components/pages/AdaptiveTutorPage.tsx`): a client component. It uses the shared tab shell (`ToolTabsHub`), wraps the lesson tab in the shared session list (`ToolSessions`, tool id `learning.tutor.adaptive`, with a picker), and reads `?topic=` to skip the list.

Lesson page (`components/pages/TutorPage.tsx`): the form, the version history, and the result. It builds each request, keeps the active version, and marks lessons "I get it".

Prompt Templates page (`components/pages/PromptManagerPage.tsx`): the list of templates, the editor, and the starter examples. Uses `window.confirm` for the discard and replace and delete prompts.

Result parts (`components/results/`):

- `TutorResult.tsx`: one lesson: the question, the explanation, the memory hook, the "Your turn" box with the reply form and quick replies, "I get it", and the AI notice.
- `TutorResponseHistory.tsx`: the version bar (previous, next, delete this version, reset).

Field part (`components/fields/SystemPromptSelector.tsx`): the dropdown of built-in and saved personas that fills the teaching field.

Hooks (`hooks/`):

- `useResponseVersions.ts`: keeps the version list in browser local storage (`learning.tutor.responses.v1`), with push, go to, remove, mark and reset.
- `usePromptTemplates.ts`: loads the shared templates through `getAllPromptsAction`.

Server actions (`"use server"`):

- `actions/explain.ts`: `tutorExplainAction`. Builds the prompt from the form, calls the model once and returns the lesson.
- `actions/prompts.ts`: list, save, rename, duplicate and delete templates.

Libraries (`lib/`):

- `options.ts`: the learning-style choices (six styles, with Random), and the three example questions.
- `personas.ts`: the three built-in personas (`socratic_tutor`, `plain_language`, `exam_coach`).
- `prompt-db.ts`: the file store for templates (one JSON file per template).
- `understood.ts`: marks a version as understood and counts the marked versions. Pure functions, no model call.
- `parse.ts` and `action-error.ts`: parse the input, and turn an error into a message the person can read.

Types (`types/index.ts`): the form schema, the follow-up schema, the lesson schema, and the template schema.

Shared pieces:

- The explainer shell (`features/learning/explainer/components/ExplainerPageShell.tsx`), the draft status (`DraftStatus.tsx`), the "More options" group (`OptionalFields.tsx`), the form actions (`FormActions.tsx`), and the field components (`fields.tsx`). These give the busy state, "Stop waiting", the draft status and the reset controls.
- The persisted form hook (`features/learning/explainer/hooks/usePersistedForm`) and the request hook (`useToolRequest`).
- `features/learning/lib/structured` (`runStructured`): asks the model for one tool call with a schema and reads its arguments.
- `features/ai/lib/llm` (`getLlmForCurrentUser`): picks the person's model profile.
- `lib/data-dir` (`dataPath`): the app data folder, used for the template files.

## Server and browser split, and why it matters

- The model call is on the server (`tutorExplainAction`). The browser sends the form values, and for a reply also the previous explanation, the previous question and the reply.
- Lesson versions are never sent to the server. They live in local storage in this browser. The "I get it" mark is local too and makes no model call.
- Templates are stored on the server, so every person sees the same list. That is why deleting a template removes it for everyone. The dialog says so.

## Request paths

First question:

```
Browser: "Explain it to me" → tutorExplainAction(values)
Server:  validateIdentity → parse the form → model call (one tool call) → return the lesson
Browser: add the lesson as a new version → show it
```

Reply under a lesson:

```
Browser: "Check my answer", or a quick reply → tutorExplainAction(values with source question, followUp)
Server:  validateIdentity → parse the form and the follow-up → model call with the previous explanation and question → return
Browser: add a new version → show it
```

Save a template:

```
Browser: "Create template" / "Save changes" → check the fields → savePromptAction (or rename)
Server:  validateIdentity → parse → write templates/<name>.json → revalidate the page
Browser: success message, refresh the list
```

## Connections to other apps

- The "Tutor" links from other pages use `?topic=`. Known sender: none confirmed in the files read.
- The Learn category groups this app with Study Plan and Key Points. The apps do not share data.
- Knowledge Maps has its own tutor (`features/learning/knowledge-map`). It is not this app.

## AI and external calls

What runs on the server:

- One model call for each lesson or reply, at temperature 0.3, using the person's default model profile (`getLlmForCurrentUser()`, no tier given, so the default tier).
- Template actions make no model call.

What user data is sent to the model:

- The student question, the level, the learning style (Random is resolved to one style first), the current scenario, the previous lesson, the teaching persona text, and for a reply: the previous explanation, the tutor's question and the student's reply.

What comes back: the explanation text, the memory hook (or empty), and the feedback that ends with a question.

What the person sees on failure: the message "The lesson could not be generated. Please try again." when the error is not readable, or the error message from the server. The form values are kept. A reply that fails keeps the reply text in its box (`TutorResult` keeps it until the next version shows).

eu-compliance-review applies: the question, the level, the scenario and the reply are personal data and are sent to a model. The on-screen notice is "Your question and settings are sent to the AI model." and, under each lesson, "AI-generated. Your question, persona, settings, and replies are sent to the AI model. Check important facts against your course material." Template content typed by one person is read by every person who uses the app.

## Open questions

- The session list (`ToolSessions`) is a shared component. Where its sessions are stored was not traced.
- The model's limits and retries in `runStructured` were not read.

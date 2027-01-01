# Path map: architecture

## Parts

- **Route pages**: `webui/src/app/(authenticated)/path/map/page.tsx` (server; shows the active path or the setup form) and `.../path/map/new/page.tsx` (server; setup form with cancel).
- **Setup form** `webui/src/features/path/map/components/SetupForm.tsx`: the goal, field, country, hours, and "Where are you now?" inputs; the two create buttons; the working line.
- **Shared fields** `DetailFields.tsx`: the field-type radios, goal, field, country and hours inputs. Used by setup and by "Edit goal and details".
- **Path view** `MapView.tsx`: the path header, the "Your next step" card, the stage list, side panels (other goals, sources, manage).
- **Next step card** `NextStep.tsx`: shows the next open checkpoint, or the move to the next stage.
- **Stage editor** `StageEditor.tsx`: edit, add, remove and reorder stages and checkpoints.
- **Two-tap button** `TwoTapButton.tsx`: the second-tap guard used for destructive actions. Shared with the budget and coach screens.
- **Server actions** `webui/src/features/path/map/actions.ts`: create, redraft, save stages, save details, tick, set stage, confirm draft, switch, delete.
- **Draft** `lib/draft.ts` (server only): builds the AI request, calls the model, and keeps only sources that came from the search.
- **Stage rules** `lib/stages.ts` (pure): progress, open checkpoint, merge of edits (ticks come from the stored copy), build of stages from plain text, search query text.
- **Templates** `lib/templates.ts` and **examples** `lib/examples.ts`: starter stages by field type, and example goals for the setup form.
- **Shared path store** `webui/src/features/path/lib/store.ts` and rules `lib/paths.ts`: read, normalise and write the person's path file. Shared with other My Path screens.
- **Cascade delete** `webui/src/features/path/lib/cleanup.ts`: removes a deleted path's data from the other My Path files.
- **Shared types** `webui/src/features/path/types.ts` (paths, stages, checkpoints, packs and limits) and `features/path/map/types.ts` (inputs).

## Server and browser split

- The **server** holds the AI calls, the search calls, the checks on input, and every write. The AI module is marked `server-only`.
- The **browser** shows the path, sends ticks and edits, and holds the drafts in the form. Ticks use an optimistic update, so the checkbox moves at once and is confirmed by the server.
- Why it matters: the draft can take up to 300 seconds (`maxDuration` in the page), so the browser shows a working line and the form stays disabled until the server answers.

## Request path

```
Draft my path with AI (setup form)
  → createPathAction (server) → validateIdentity → check the form (SetupSchema)
  → count paths (max 10)
  → draftStages:
      getLlmForCurrentUser (fails early if no AI setup)
      → searchCandidates (3 queries from goal, field, country; stops after 25 s)
      → runStructured (model must answer through one forced tool call "draft_path")
      → strip links not from the search results
      → keep cited sources from the results (max 12)
  → buildStages (ids made on the server) → PathSchema.parse
  → updatePaths (make it the active path) → revalidate /path
  → client: router.push("/path/map"); if no search results, a warning toast

Tick a checkpoint
  → optimistic tick on screen → tickAction → changePath (under the file lock)
  → PathSchema.parse → write → revalidate → server result
```

Writes to a path are read-modify-write under the file lock (`updatePaths`, via `updateUserData`), so two tabs do not lose each other's changes.

## Connections to other apps

- **My Path (shared file)**: the stages and paths are stored in the same file that other My Path screens read (Today, Recovery, Scores, Coach circle, Mastery, Situations, Known). See [Promise Land](../promise-land/README.md) for one link (path goals).
- **Coach circle** (`webui/src/features/path/coach/`): coach invitations are tied to a path id. Deleting a path removes those invitations (`cleanup.ts`). See [Coach circle](../coach-circle/README.md).
- **Scores, Today, Known, Situations**: `removePathData` also removes this path's records from the scores file, the today file, the saved situations file, and the known-skills file.
- **Money**: a goal about money uses a separate template (`isMoneyGoal`, `MONEY_NOTE` from `features/money/lib/topics.ts`), and the Money app can add a money path with `addMoneyPathAction`. See [Money calculators](../money-calculators/README.md) and [Budget](../budget/README.md).
- **Web search**: `features/learning/resource-suggestor/lib/web-context.ts` and `lib/sources.ts` are shared with the learning resource suggestor.

## AI and external calls

- **Model**: the draft is sent to the model the signed-in user has set up (`getLlmForCurrentUser`, `features/ai/lib/llm.ts`). The call is made on the server through `runStructured` with a zod schema. The model must answer by calling the tool `draft_path`. Temperature is 0.3.
- **What is sent to the model**: the goal, field, country, hours per week, the "Where the person is now" note, the safety note for the chosen field type, and the search results (titles, links and snippets).
- **What is sent to web search**: three queries built from the goal, field and country. No name or note is sent to search.
- **What comes back**: stages (title, summary, checkpoints) and a list of cited links. Links are kept only if they match a search result. A model "cannot help" answer shows its message and saves nothing.
- **On failure**: if the model step fails, the error message is shown and the path is not changed. If the search gives nothing, the draft is still made, with no sources; the person sees the warning "Web search was unavailable, so this draft has no sources. Check every step with the official body."
- **Person's view**: the draft is marked "AI-made draft. Check it before you rely on it." until the person confirms it.
- **Privacy**: the setup form says what is sent (see `flow.md`). The Money note and field safety notes are shown on the page.
- **eu-compliance-review applies**: personal data (goal, hours, the "Where are you now?" note) goes to a model and a web search. Check retention and consent wording before changing this flow.

# Study Plan: architecture

## The parts

Pages (server components, `webui/src/app/(authenticated)/learn/roadmap/`):

- `page.tsx`: loads the roadmap list on the server and renders the Plan tabs. Its loading state is in `loading.tsx`.
- `[id]/page.tsx`: loads one roadmap, calls `notFound()` when it is missing, and renders the detail view keyed by the roadmap id.
- `layout.tsx` (of the Learn area, `webui/src/app/(authenticated)/learn/layout.tsx`): checks identity and the active master subject, and remounts the page when the subject changes.

Components (client, `webui/src/features/learning/roadmap/components/`):

- `PlanHubPage.tsx`: the three-tab shell (Roadmaps, Daily Plan, What To Do Now). It uses the shared `ToolTabsHub` (`webui/src/features/learning/components/ToolTabsHub.tsx`), which reads `?tool=`.
- `RoadmapListPage.tsx`: the header, the "Up next" card, search, the card grid, and the delete dialog.
- `CreateRoadmapForm.tsx`: the "Create Roadmap" dialog. It keeps its draft in the browser.
- `RoadmapCard.tsx`: one roadmap in the list, with progress and the "Next:" line.
- `NextUpCard.tsx`: the "Up next" card, used on the list and on the detail page.
- `RoadmapDetailPage.tsx`: the detail page state. It holds the roadmap, the save queue, the undo window and the two views.
- `MainPointItem.tsx` and `SubtopicItem.tsx`: one row each, with expand, mark done, rename, delete, generate and add.
- `AddPointForm.tsx`, `InlineEditForm.tsx`, `ConfirmDeleteDialog.tsx`, `ProgressBar.tsx`: small shared controls.
- `mindmap/RoadmapMindMap.tsx`, `mindmap/NodePanel.tsx`, `mindmap/MindMapPhone.tsx`: the mind map view, its side panel, and the phone layout.

Server actions (`"use server"`, `webui/src/features/learning/roadmap/actions/`):

- `crud.ts`: list, get, create, save and delete a whole roadmap.
- `generate.ts`: generates the persona and the main points for a new roadmap. Nothing is saved.
- `expand.ts`: generates subpoints for one main point (the list view's "Generate subpoints"). It replaces that point's children.
- `expand-node.ts`: adds one level of AI points under any node (the mind map panel). It adds to the existing children.
- `node-ops.ts`: add, rename, toggle done and remove one node. Each call changes only that node.

Libraries (`webui/src/features/learning/roadmap/lib/`):

- `db.ts`: the file store for roadmaps, with a file lock for writes.
- `generate.ts`: the model calls (persona, main points, subpoints, child points).
- `tree.ts`: walks and edits the nested points by path (for example `mapAtPath`, `detachAtPath`, `insertAtPath`).
- `progress.ts`: counts done points, and finds the next open point (`nextOpenNode`, `nextOpenPath`, `pickNextUp`, `nextOpenTitle`).
- `export.ts`: turns a roadmap into a Markdown checklist for "Copy as Markdown".
- `options.ts`: the level, mode and persona choices, and the default values.
- `result.ts`: the `failure()` helper that turns an error into a readable message.

Shared pieces used by this app:

- Identity and master subject: `features/identity/lib/auth-guard`, `features/master-subject/lib/context`, `features/master-subject/lib/scope`.
- AI access: `features/ai/lib/llm` (`getLlmForCurrentUser`, with a `light` or default tier) and `features/learning/lib/structured` (`runStructured`, which asks for one tool call and reads its arguments).
- Form state in the browser: `features/learning/explainer/hooks/usePersistedForm` and `useToolRequest`. The Create dialog and the Daily Plan use them.

Daily Plan (tab) parts: `webui/src/features/learning/guides/components/pages/DailyPlanPage.tsx`, `guides/actions/daily-plan.ts` (`dailyPlanAction`), and `guides/lib/generate.ts`.

What To Do Now (tab) parts: `webui/src/features/learning/what-to-do-now/`:

- `components/WhatToDoNowPage.tsx`, `WhatToDoNowForm.tsx`, `WhatToDoNowResults.tsx`: the page, the form and the result.
- `hooks/useWhatToDoNow.ts`: the page state, and saving the draft.
- `actions.ts`: `loadWhatToDoNowDraft`, `saveWhatToDoNowDraft`, `loadRoadmapGoals` (reads the roadmaps), and `getNextActions` (calls the model).
- `lib/store.ts`: one saved draft per master subject, in the user data store.
- `lib/schema.ts`, `lib/normalise.ts`, `lib/validate.ts`: the model's output shape, its clean-up, and the input limits.

## Server and browser split, and why it matters

- The roadmap lives in the browser while the person works on it. Each tick, rename, add or remove is shown at once and then sent to the server as one node action. The server copy replaces the shown copy only when the queue of sends is empty and nothing is unsaved. This stops a slow reply from undoing a tick the person made a moment later.
- The server is the only writer of `roadmaps.json`. It re-reads the stored roadmap under a file lock before each change, so two edits from two tabs are not lost.
- The AI calls always run on the server. The browser sends the roadmap's subject and the existing titles; the server reads the person's own AI profile and sends the prompt to the model.
- A removal is shown at once but sent only after an 8-second undo window (`UNDO_WINDOW_MS`). If the person leaves the page in that window, the removal is still sent.

## Request paths

Tick a point done (list view):

```
Browser: tap the checkbox → show the change at once → add to the send queue
Server:  validateIdentity → master subject scope → file lock → change the one node → write the file
Browser: when the queue is empty, show the server's copy
```

Create a roadmap:

```
Browser: "Generate Main Points" → generateRoadmapAction
Server:  validateIdentity → persona call → main points call → return the draft (nothing saved)
Browser: "Create Roadmap" → createRoadmapAction → save → go to /learn/roadmap/[id]
```

Generate subpoints for one main point (list view):

```
Browser: "Generate subpoints" → confirm if there are children → expandTopicAction
Server:  load the roadmap → subpoints call → lock → re-read → replace that point's children → write
Browser: show the returned milestone and subpoints
```

Add AI points under any node (mind map):

```
Browser: NodePanel "Generate subpoints" → expandNodeAction(path, count, focus)
Server:  load → child points call → lock → re-read → add only the new points, never past 200 in total → write
Browser: show the returned children
```

## Connections to other apps

- Lists the roadmaps' next steps for What To Do Now (`loadRoadmapGoals`).
- Other places that read roadmaps were not checked. Only What To Do Now was confirmed to read them.
- Topic of the Day, How to Be 1% and Knowledge maps have their own stores. Study Plan does not read them.
- The AI settings (model profile per tier) are shared with every AI app, through `features/ai/lib/llm`.

## AI and external calls

What runs on the server:

- Roadmap creation: two model calls. First a persona ("expert persona system prompt"), then the main points. The main points call asks for 4 to 6 headings for a short roadmap and 7 to 12 for a detailed one.
- Subpoints for a main point: one call that returns subpoints and a milestone. It asks for 3 to 5 (short) or 6 to 10 (detailed).
- Child points under any node (mind map): one call that returns a list of titles. The count is 1 to 8, or "best fit", where the model picks between 2 and 8.
- Daily Plan: one call through `dailyPlanAction`.
- What To Do Now: one call through `getNextActions`, with the light tier, temperature 0.4.

What user data is sent to the model:

- Roadmap creation: the subject, the start and target levels, the mode, the user's instructions, and the persona.
- Subpoint generation: the subject, levels, instructions, the full list of main points, the point being expanded, the persona, and the existing titles.
- Child points: the subject, the target level, the mode, the titles from the top of the roadmap down to the node, the existing sibling and child titles, the focus text, and the user's instructions.
- Daily Plan: the topic, the subtopic preference, the level, the target, what the person already knows, the learning focus, the history text and the minutes.
- What To Do Now: the goals, the current date and time, the situation, the extra information, and the steps already done.

What comes back: validated titles and milestone text. Empty results are refused ("The model returned no subpoints. Nothing was changed.", "The model returned no main points. Try again.", "No actions came back. Add a little more detail and try again.").

What the person sees on failure: a red message near the action, for example "Could not generate subpoints. Try again." or "Could not generate main points. Try again.". Their roadmap is not changed.

Limits: each person has a rate limit on AI calls (`aiCallLimiter`). A call over the limit throws `AiRateLimitError`.

eu-compliance-review applies: the roadmap subject, the levels, the instructions, the Daily Plan history, and the What To Do Now goals and situation are personal data and are sent to a model. The in-app notice is described in `flow.md` and `design.md`.

## Open questions

- The exact model and provider depend on each person's AI profile settings. The code does not name one.
- The AI call limit per minute is set in `aiCallLimiter`; its value was not read here.

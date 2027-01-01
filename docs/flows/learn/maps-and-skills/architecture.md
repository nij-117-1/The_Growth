# Maps & Skills: architecture

## The parts

Hub page (`webui/src/app/(authenticated)/learn/knowledge-map/page.tsx`): a server component. It calls `listMapsAction()` and `listTreesAction()` in parallel and renders `MapsHubPage`, inside `Suspense`.

Hub tabs (`webui/src/features/learning/knowledge-map/components/MapsHubPage.tsx`): a client component with the shared titled tab header (`ToolTabsHub` with `title="Maps & Skills"`). Tab "Knowledge Maps" shows `KnowledgeMapListPage`; tab "Skill Trees" shows `SkillTreeListPage` from the skill-architect feature.

Map list (`components/KnowledgeMapListPage.tsx`): the intro and "When to use a map" disclosure, the "New map" form, the examples, the filter box, the map cards with progress, and the delete confirmation. It reads the create-from-source action for the "Start a map from your study" import.

Map page (`webui/src/app/(authenticated)/learn/knowledge-map/[id]/page.tsx`): a server component. It reads the map with `getMapAction(id)`, returns not found when missing, and renders `KnowledgeMapEditor`. Its metadata is "{subject} | Knowledge Map".

Map editor (`components/KnowledgeMapEditor.tsx`, about 700 lines): the header (rename, the "More map actions" sheet, save status), the toolbar (find, view switch, expand and collapse, tidy, overview, focus chain), the canvas or outline, the side panel, the selection panel, the conflict and failed-save notices, and the confirmation dialog.

Editor state (`hooks/useMapEditor.ts`): holds the map, the selection, the undo window, the save queue, and the version check. It calls the save action and handles conflicts.

Point panel (`components/KnowledgeNodePanel.tsx` with tabs): four tabs, each a component:

- `node/TutorChat.tsx` (Tutor): the chat log, the composer, and the proposals to add points. Chat state is in `node/controller.ts` and `lib/chat-store.ts`.
- `node/BranchesTab.tsx` (Subpoints): add by hand, list the branches, break down a point with the model, and "Save and add branches" from the person's own text.
- `node/NotesTab.tsx` (My notes): the notes, with Markdown, and the reference text (summary) with a remove button.
- `node/ActionsTab.tsx` (Manage): type and group, summarise, show only this branch, move under, merge into, import under, copy, download, study links, prune, and delete.
- `node/Notice.tsx`: the shared message line for an action.

Other editor parts: `MapOverview.tsx` (the overview sheet), `MapGuide.tsx` (the tutor guide editor), `OutlineView.tsx` (the outline), `SelectionPanel.tsx` (several selected points), `Synthesis.tsx` (the branch summary), `ImportDialog.tsx` (import from study material), `ConfirmDialog.tsx`, `MapThisButton.tsx`, `NodeMarkdown.tsx`, `kinds.tsx` (the colour and label for each point type), `export.ts` (Markdown of a branch).

Server actions (`webui/src/features/learning/knowledge-map/actions/`, `"use server"`):

- `maps.ts`: list, get, create (from a subject), save (with the version check), and delete.
- `expand.ts`: `expandKnowledgeNodeAction` (write what you know, and the model adds branches).
- `assist.ts`: suggest branches, chat (get and ask), save the tutor guide, clear a point's chat, and summarise a branch.
- `import.ts`: list import options, create a map from study material, and import one branch.

Libraries (`webui/src/features/learning/knowledge-map/lib/`):

- `db.ts`: the map store (one user-data namespace, `knowledge-maps`), with the version check and the limits.
- `chat-store.ts`: the per-point chat store (`knowledge-map-chats`, the last 30 messages per point).
- `generate.ts`: the model prompts (guide, branches, suggestions, answers, synthesis).
- `guide.ts`: writes the tutor guide for a map (on first open, or later).
- `sources.ts`: lists the import sources and turns one into a point (no model call).
- `node-ops.ts`: pure tree edits (add, move, merge, prune, group).
- `outline.ts`, `hub.ts`, `map-sync.ts`, `import-content.ts`: outline text, hub summaries and progress labels, save queue logic, and import parsing.
- Tests: `db.test.ts`, `hub.test.ts`, `node-ops.test.ts`, `outline.test.ts`, `tree-rules.test.ts`, and `types/kinds.test.ts`.

Types (`types/index.ts`): point kinds (`topic`, `prerequisite`, `explanation`, `example`, `note`, `application`, `tradeoff`, `counterexample`), the map and point schemas, and the limits.

Skill trees (`webui/src/features/learning/skill-architect/`):

- `components/SkillTreeListPage.tsx`, `SkillTreeCard.tsx`, `SkillTreeCreatePage.tsx`, `SkillTreeDetailPage.tsx`, `SkillProgressPanel.tsx`, `RegenerateTreeDialog.tsx`, and `results/SkillArchitectResult.tsx`.
- `actions/generate.ts` (generate a new tree), `actions/trees.ts` (list, get, save, delete), `actions/edit.ts` (edit a tree), `actions/progress.ts` (log progress).
- `lib/generate.ts` (the model prompt), `lib/db.ts` (one file per tree), `lib/progress.ts` and `lib/progress-model.ts` (progress rules), `lib/tree-edit.ts` (edits), `lib/skill-ids.ts` (ids for skills), `lib/outline.ts` (the Markdown checklist).

## Server and browser split, and why it matters

- Maps are saved by the server after a version check. Each save names the version the person was looking at. If the stored map has moved on, the server refuses and returns the latest map, and nothing is written. The browser then offers "Apply my changes to the latest" or "Load the latest and drop mine". This keeps two tabs from overwriting each other.
- Chats are stored apart from the map, so a chat message never causes a map save conflict.
- AI calls run on the server. The browser sends the map id, the point's id or path, the person's text or question, and the version.
- The browser queues saves and shows "Saving…", "Unsaved changes" or "Saved" in the header.
- Delete, move, merge and prune are shown at once and undone locally for a few seconds. The toast "Too late to undo. The change is already saved." appears when an undo is asked after a save.

## Request paths

Save a map (the queue):

```
Browser: a change → show it at once → queue the save with the version it was based on
Server:  validateIdentity → master subject scope → version check → write the map → bump the version
Browser: version moved on? show the conflict notice. Otherwise mark saved
```

Write what you know under a point:

```
Browser: "Save and add branches" → expandKnowledgeNodeAction(mapId, path, text, baseVersion)
Server:  validateIdentity → light-tier model call (is it a request or knowledge?) → add the branches if the map is still at baseVersion → return
Browser: show the added branches, or the question the model asked
```

Ask the tutor about points: `askAction(mapId, nodeIds, question)` → the server reads the points, the map's tutor guide and the recent chat → one model call → saves the two new messages → returns the chat with any proposals. Proposals are added only when the person taps "Add" (or "Add all"), unless they asked for the points to be added at once.

Break a point down: `suggestBranchesAction(mapId, nodeId, mode, depth, focus)` → one model call (light tier) → returns 3 to 6 suggestions. Nothing is added until the person ticks them and presses "Add … selected".

## Connections to other apps

- Imports from Topic of the Day (`topic-of-the-day`), How to Be 1% (`one-percent`) and the Explainer's saved answers (`explainer`, `explainer-saved`), through `lib/sources.ts`. Parsing is done without a model call.
- The "Map this" buttons on those pages start a new map (`MapThisButton.tsx`).
- The Manage tab links to the Tutor, How to Be 1%, Topic of the Day and the memory quiz.
- Skill trees are stored apart from maps. They share only the hub page.

## AI and external calls

What runs on the server:

- Tutor guide (light tier): one call per map, written on first open; 120 to 250 words.
- Branches from the person's text (light tier): one call; returns up to 8 branches, and says whether the text is a request or what the person knows.
- Suggestions under a point (light tier): one call; 3 to 6 suggestions, and optional children when the depth is 2.
- Tutor answers (default tier): one call for a question about one point or a selection; usually under 250 words.
- Branch summary (default tier): one call.
- Skill tree generation and progress updates: one call each (skill-architect `lib/generate.ts`, default tier).

What user data is sent to the model:

- The map's subject, its tutor guide, the chosen points' titles, notes and reference text, the person's question, the person's text, and the focus text. For a skill tree: the topic, the current level, the target and the constraints, and for progress updates the progress note.

What comes back: validated branch titles, explanations and question text; validated answer text; validated summary text. Failures show a notice on the panel. The map is not changed on failure.

What the person sees on failure: the notices inside each tab (`Notice` with the server's message), for example "Write what you know about this point first." for an empty text. The map stays as it was.

eu-compliance-review applies: the notes, questions and skill-tree answers are personal learning data sent to a model. The map overview says so: "Sends the map's titles, notes, and reference text to the AI model." The skill-tree and Tutor notices were not all read (see `flow.md`).

## Open questions

- The per-map and per-point limits are in `types/index.ts`; the save behaviour at the limits was checked in the schema only, not in the UI.
- The undo timing (8 seconds) is stated in the feature README; the constant was not traced in the editor hook.
- The skill progress update flow (`actions/progress.ts`) was read for its shape only.

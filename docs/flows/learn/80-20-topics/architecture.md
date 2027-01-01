# 80/20 Topics: architecture

## The parts

- **List page** (`webui/src/app/(authenticated)/learn/pareto-topics/page.tsx`, server component): loads the signed-in user's lists and renders the header and the lists view.
- **New-list page** (`.../pareto-topics/new/page.tsx`, server component): reads `?field=` and renders the new-list form.
- **List detail page** (`.../pareto-topics/[id]/page.tsx`, server component): finds one list by id; shows "List not found" when it is missing.
- **Lists view** (`webui/src/features/learning/pareto-topics/components/ParetoListsView.tsx`, client): the cards, the empty state, and the New topic list button.
- **New-list view** (`components/ParetoNewView.tsx`, client): the field, level, goal, and instructions; the worked examples; the Generate topics button.
- **List detail** (`components/ParetoListDetail.tsx`, client): the coverage bar, the topic cards with the Keep control, the kept list, the coach note, Find more topics, Edit details, and Delete.
- **Edit form** (`components/ParetoEditForm.tsx`, client): edits the field, goal, level, and instructions of a list; asks "Find new topics with these details?" before it generates.
- **Coverage** (`components/CoverageBar.tsx`, `lib/coverage.ts`): adds up the work shares of the ticked topics (capped at 100) and draws the bar.
- **Export** (`components/KeptExport.tsx`, `lib/export.ts`): builds Markdown for the kept topics in the browser; nothing is sent.
- **Draft hook** (`hooks/useLocalDraft.ts`): keeps the new-list form in the browser until the list is made.
- **Server actions** (`webui/src/features/learning/pareto-topics/actions.ts`): `loadParetoListsAction`, `createParetoListAction`, `findMoreParetoTopicsAction`, `saveParetoListDetailsAction`, `toggleParetoTopicAction`, `deleteParetoListAction`. Each returns `{ ok, data }` or `{ ok: false, error }`.
- **Store** (`lib/store.ts`): reads and writes the lists in the learner's data folder.
- **Rules and checks** (`lib/validate.ts`, `lib/normalise.ts`, `lib/schema.ts`, `lib/input.ts`, `lib/kept.ts`; their rule tests are in `lib/*.test.ts`): check and tidy the form values and the model's reply.
- **Options** (`options.ts`): defaults, the three level presets, the worked examples, the storage namespace, and the draft key.

## Server and browser split

- The browser shows the forms, the cards, the coverage bar, and the export. Ticks and edits are sent to the server as actions.
- The server reads and writes the lists, calls the AI model, and checks the reply before it is saved.
- Why it matters: the list is stored under the learner's account, and the AI key stays on the server.

## Request path

```
New list (browser)
  → createParetoListAction (server action)
    → validateIdentity and master subject
    → check the form values
    → runStructured (signed-in user's light AI model, tool for core topics, skip areas and coach note)
    → save the new list in the learner's data folder
    → return the list (the topics are saved when they come back)
    → the browser opens /learn/pareto-topics/<id>

Tick a topic (browser) → toggleParetoTopicAction → save → return the list
Find more topics (browser) → findMoreParetoTopicsAction → AI step with the same form → merge (kept topics stay)
Edit details (browser) → saveParetoListDetailsAction → if the form changed, confirm "Find new topics with these details?"
Delete (browser) → deleteParetoListAction → remove the list
```

## Connections to other apps

- **Next Topics**: hand-off link `/learn/pareto-topics/new?field=X` fills the field only.
- **Topic of the Day**: the **Study daily** link on a list points to the daily topic for the first kept topic.
- **Master subject** (`features/master-subject`): each list belongs to the subject it was made under.

## AI and external calls

- **Core topics (signed-in user's light AI model)**: sent: the field, the goal, the level, the instructions, and a random seed. Returned: topics (title, why it matters, key ideas, and a rough share of work), areas to skip, and a coach note. The model's output is marked "AI-generated · check before you keep" on the list.
- **Find more topics**: sends the list's field, goal, level, and instructions to the AI model in the signed-in user's settings. The note says: "Find more sends this list's field, goal, level and instructions to the AI model in your settings."
- **Failure**: the AI error is returned to the page. Messages include "Could not reach the server. Try again." and, for an empty reply, "No topics returned" with "Make the field more specific, then try again."
- **eu-compliance-review applies**: the learner's goal and instructions are sent to the AI model.

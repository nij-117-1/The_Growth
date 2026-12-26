# Knowledge maps

Purpose: show the learner what they already know about a topic and where it runs out.

- **Knowledge only:** a map explains a topic. Points are never tasks, projects, quizzes or to-dos. Prompts forbid them, and the kinds are subtopic, prerequisite, explanation, example, note, application, trade-off and counterexample. Saved maps and replies with the retired kinds (task, project, question) load as subtopics (`types/index.ts`, tested in `types/kinds.test.ts`).
- **Tutor:** one chat per point, or for a selection of up to 12 points. Replies can propose knowledge subpoints that are added with one tap, or at once when the learner asks for that (`actions/assist.ts`). Quick questions explain, compare, or give a worked example.
- **Break down:** the point's "Break this down into subpoints" section gives each subpoint a title and a short explanation, shown as its own card. The learner can pick a type (Subpoints, Prerequisites, Counterexamples, Trade-offs, Applications), write their own query, and go two levels deep. The explanation is saved as the point's reference text, and nothing is added until ticked.
- **Guide:** each map gets a tutor guide, written on first open, added to every AI call and editable in the overview (`lib/guide.ts`). Map saves never change it.
- **Grow:** write what you know (My notes) and branches are added from it.
- **Layout:** automatic, with per-point drag offsets that branches follow. Groups are named sets drawn as boxes (`features/mindmap`).
- **Yours vs not:** suggested and imported points are dashed until you add notes or pin them. Reference text (`summary`) is kept apart from your `notes`.
- **Node tools:** type and colour, group, crux pin, move, merge, prune, focus, branch export, AI summary. Delete, move, merge and prune can be undone for 8 seconds.
- **Connections:** import from Topic of the Day, How to Be 1% and Explainer (`lib/sources.ts`, parsed without a model call), "Map this" buttons on those pages, and links back from a point.
- **Storage:** maps in `knowledge-maps`, chats in `knowledge-map-chats` (last 30 per point or selection), so a chat never causes a save conflict.
- A failed save keeps the edits and offers retry or drop. A version conflict offers re-apply or drop.
- Limits are in `types/index.ts`. Stored maps that exceed them do not load, so check before saving.
- Tree edits and import parsing are pure and tested: `lib/node-ops.test.ts` (run command in the file).

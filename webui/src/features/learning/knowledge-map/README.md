# Knowledge maps

Purpose: show the learner what they already know about a topic and where it runs out.

- **Grow:** write what you know (Ctrl/Cmd+Enter) and the model adds only the branches that text supports, or ask for suggestions (subpoints, prerequisites, counterexamples, trade-offs, applications; one or two levels) and pick which to keep.
- **Yours vs not:** suggested and imported points are dashed until you add notes or pin them. Reference text (`summary`) is kept apart from your `notes`.
- **Node tools:** node chat (`actions/assist.ts`), crux pin, move, merge, prune, focus, branch export, AI summary. Delete, move, merge and prune can be undone for 8 seconds.
- **Connections:** import from Topic of the Day, How to Be 1% and Explainer (`lib/sources.ts`, parsed without a model call), "Map this" buttons on those pages, and links back from a point.
- **Storage:** maps in `knowledge-maps`, chats in `knowledge-map-chats` (last 30 per point), so a chat never causes a save conflict.
- A failed save keeps the edits and offers retry or drop. A version conflict offers re-apply or drop.
- Limits are in `types/index.ts`. Stored maps that exceed them do not load, so check before saving.
- Tree edits and import parsing are pure and tested: `lib/node-ops.test.ts` (run command in the file).

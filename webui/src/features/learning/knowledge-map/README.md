# Knowledge maps

Purpose: show the learner what they already know about a topic and where it runs out.

- **Tutor:** one chat per point, or for a selection of up to 12 points. Replies can propose typed points (task, project, note, example and so on) that are added with one tap, or at once when the learner asks for that (`actions/assist.ts`).
- **Guide:** each map gets a tutor guide, written on first open, added to every AI call and editable in the overview (`lib/guide.ts`). Map saves never change it.
- **Grow:** write what you know (My notes) and branches are added from it, or pick typed suggestions (Subpoints).
- **Layout:** automatic, with per-point drag offsets that branches follow. Groups are named sets drawn as boxes (`features/mindmap`).
- **Yours vs not:** suggested and imported points are dashed until you add notes or pin them. Reference text (`summary`) is kept apart from your `notes`.
- **Node tools:** type and colour, done mark, group, crux pin, move, merge, prune, focus, branch export, AI summary. Delete, move, merge and prune can be undone for 8 seconds.
- **Connections:** import from Topic of the Day, How to Be 1% and Explainer (`lib/sources.ts`, parsed without a model call), "Map this" buttons on those pages, and links back from a point.
- **Storage:** maps in `knowledge-maps`, chats in `knowledge-map-chats` (last 30 per point or selection), so a chat never causes a save conflict.
- A failed save keeps the edits and offers retry or drop. A version conflict offers re-apply or drop.
- Limits are in `types/index.ts`. Stored maps that exceed them do not load, so check before saving.
- Tree edits and import parsing are pure and tested: `lib/node-ops.test.ts` (run command in the file).

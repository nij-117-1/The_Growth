# Knowledge maps

Purpose: show the learner what they already know about a topic and where it runs out.

- Start from one point, write what you know (Ctrl/Cmd+Enter sends), and the model adds the branches the text supports. Vague text gets a follow-up question and nothing is saved.
- The panel lists a point's branches, so you can go deeper without going back to the canvas.
- Typed text and unsaved note edits stay per point while the page is open.
- A failed save keeps the edits and offers retry or drop. A version conflict offers re-apply or drop.
- Copy outline puts the map and notes on the clipboard as Markdown (`lib/outline.ts`).
- Limits (titles, subject, notes, node count) are in `types/index.ts`. Stored maps that exceed them do not load, so check before saving.

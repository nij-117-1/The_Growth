# Roadmap

Why it exists: turn a goal into an ordered path, and always know the next step.

- Create: generate main points with AI, edit the list, or write it by hand.
- Track: check points off at any depth. "Continue" jumps to the first open point.
- Go deeper: generate subpoints per main point (list view) or under any point (mind map).
- Copy as Markdown: exports the roadmap as a nested checklist (`lib/export.ts`).

Actions that call the model, create, or delete return `{ ok, data | error }`, because production
builds hide the message of a thrown server-action error. `lib/db.ts` fills missing `subtopics`
on older records when it reads them.

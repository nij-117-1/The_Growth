# Skill trees

Purpose: tell the learner what to learn next and how to prove it.

- Only the topic must be typed. The answers are stored on the tree (`inputs`, optional) and prefill Regenerate.
- Next up shows the first unfinished skill and the proof of mastery for its level.
- Finished skills survive AI progress updates, even if the model leaves them out (`lib/progress.ts`).
- Library cards show done counts. Copy checklist exports the tree as Markdown (`lib/outline.ts`).

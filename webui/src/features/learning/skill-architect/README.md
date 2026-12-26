# Skill trees

Purpose: tell the learner what to learn next and how to prove it.

- Only the topic must be typed. The answers are stored on the tree (`inputs`, optional) and prefill Regenerate.
- Next up shows the first unfinished skill and the proof of mastery for its level.
- Finished skills survive AI progress updates, even if the model leaves them out (`lib/progress.ts`).
- Library cards show done counts. Copy checklist exports the tree as Markdown (`lib/outline.ts`).
- Desktop (1024 px and up): the detail page has two columns. "Your progress" on the left stays in view and scrolls inside itself; the level guide on the right is for reading. The current level is marked "You are here" and each level shows its done count. Phone stacks the same two, progress first. The create page puts the form on the left and "What you get" with example topics on the right.

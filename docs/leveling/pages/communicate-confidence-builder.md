# /communicate/confidence-builder
Status: stays as is
Address: `/communicate/confidence-builder`

## Purpose
Take the next small real-life task that builds confidence.

## What is inside
- Home: the next suggested task, your task sets, history with before and after ratings.
- One set (`/communicate/confidence-builder/[id]`): the set, the task in progress, a link to raise the comfort level when ratings rise.
- New set (`/communicate/confidence-builder/new`): area and comfort level, the AI writes small tasks. Keeps a draft on the device. Reads `?focus=` and `?comfort=`.

## Design
```
Phone               Desktop
[Next task]         [Next task / active round ] [History]
[Active round]      [Finish panel             ]
[Task sets]         [Task sets                ]
[History]
```
- Blocks: Skill switch (new set only), Finish panel, Handoff.
- Main button: start or finish the next task. Without sets: make a new set.
- Empty: no sets, with the link to make one.
- Loading: names the step while the AI writes tasks. Typed input stays.
- Error: says what failed, "Try again". The draft is kept.
- Done: Finish panel where the saved result shows now. Keeps "Trying counts".

## Flow
1. Open home. 2. Pick or make a set. 3. Rate before. 4. Do the task. 5. Rate after and finish. 6. Finish panel.
Next step: the next task from the app's own suggestion.

## Connections
- Comes from: `/personal/feel` (`feel.md`). `/dashboard` (`quest-board.md`). Skill boards (`skill-record.md`, Communication pack).
- Goes to: set and new-set pages with `?focus=` and `?comfort=`. `/dashboard`.
- Accepts `?topic=` to fill the area. `?focus=` wins over it and over the draft.
- Reads: sets, rounds, ratings, active skill.
- Writes: `practice:confidence:<round id>`, self, area People, 5 XP within the daily tick cap. Ratings are personal: never in the log or learning note.

## Skill and modes
- Skill switch and subskill on the new-set form, as theme only. No stage moves.
- A set keeps its mode and skill and shows them in words.
- No Practice/Test: a real-life task cannot be timed or checked by the app.

## Build
Step W03. Guide: `../changes/communicate.md`.

## Done when
- Finishing one task shows 5 XP, or 0 with the cap reason, and one next task.
- A round finished on either page gives the same single entry and panel.
- A General mode set sends no skill name.
- The comfort link still works and old sets open.

## Discussion points
- XP: proposal, a self tick of 5, since the app cannot check it. Other: count it as a 20 XP session.
- Ratings: proposal, never logged. Other: use the rise as a result.

## Decisions

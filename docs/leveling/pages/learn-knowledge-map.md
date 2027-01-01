# /learn/knowledge-map
Status: stays as is
Address: `/learn/knowledge-map`

## Purpose
A person opens it to see how a subject or skill fits together and pick the next part.

## What is inside
Tabs.
- Knowledge Maps: list and create. The editor (`/learn/knowledge-map/[id]`) grows, explains and edits a map, with a tutor chat per point.
- Skill Trees: list, create (`/learn/skill-architect/new`) and one tree (`/learn/skill-architect/[id]`) with levels, ticks and an update from a progress note.

## Design
Phone: actions in the point panel, tree progress first. Desktop: as today, tree in two columns.
```
[ Knowledge Maps | Skill Trees ]
For Python | General    Part: [ Whole skill ]
[ New map: subject ...... ]   [ Create ]
Point panel: Explain · Learn this · Test this
```
Blocks: Tabs page, Skill switch, Handoff, Finish panel (small).
Main button: create a map or tree.
- Empty: no map or tree yet, with the create form.
- Loading: name the step and keep the input.
- Error: say what failed and what is safe, with "Try again".
- Done: a ticked tree step shows the small panel and the next skill.

## Flow
Create, open a point or skill, learn it, test it, tick the tree step.

## Connections
- Comes from: the menu, `skill-record.md` (Skill tree tab), and links with `?topic=`, `?skill=`, `?sub=`.
- Goes to: `learn-a-topic.md` (`/learn/adaptive-tutor`), `learn-how-to-be-1-percent.md`, `what-to-learn-next.md` (`/learn/topic-of-the-day`) and `review.md` (`/remember/memory-quiz`) with the point as topic.
- Goes to: `test.md` (`/test-yourself/mcq`) with topic, skill, subskill. A tree links back to `skill-record.md`.
- Reads: active skill, maps, trees. Writes: maps, trees, and on a tree tick `learning:skill-tree:<id>:<skill>`, label "Skill tree step".
- Map editing and chat log nothing. A map point is never a task.
- Trees and roadmaps are used to suggest subskills (F2).

## Skill and modes
Skill switch yes for creating, chat, break down and the AI update. Subskill yes, as a theme: no stage moves. "Whole skill" suits a tree. No Practice/Test.

## Build
`../STEPS.md`: S01A, S08, W06. Guide: `../changes/learn.md`.

## Done when
- Both tabs open from their own address and a linked topic is filled in.
- Every link from a point opens with the point filled in.
- Editing adds no log entry. A tree tick gives one entry, from screen or chat.

## Discussion points
- Skill trees stay here and also show on the skill record. Other: move them there.
- The AI progress update records nothing. Other: count it.
- In General mode, save under the active skill, marked General (suggested, not decided).

## Decisions

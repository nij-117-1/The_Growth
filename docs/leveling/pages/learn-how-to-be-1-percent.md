# /learn/how-to-be-1-percent
Status: stays as is
Address: `/learn/how-to-be-1-percent`

## Purpose
A person opens it to get far in one field through a small daily action.

## What is inside
One app.
- Start form: field, goal, starting point, hours a week, limits.
- Coach chat, then a 4-week plan with proposed changes to accept or not.
- Today's practice with "I did it today". Saved paths can be opened and deleted.

## Design
Phone: a switch picks what to show, today's card first. Desktop: chat and plan side by side.
```
For Python | General    Part: [ ... ]
Today's practice (20 to 30 min)   [ I did it today ]
┌ Coach chat ───────┐ ┌ 4-week plan ──────┐
```
Blocks: Skill switch, Finish panel (small), Handoff.
Main button: "I did it today" once a plan exists, else start.
- Empty: "No plan yet".
- Loading: name the step and keep the typed message.
- Error: say what failed and what is safe, with "Try again".
- Done: the small panel under today's practice.

## Flow
Fill the form, talk to the coach, get the plan, do today's action, tick it, go to the next open quest.

## Connections
- Comes from: `learn-knowledge-map.md` (a point), with topic. Saved paths also open from `/learn/sessions`.
- It reads `?field=` today. Add `?topic=`, `?skill=`, `?sub=`.
- Goes to: `quest-board.md` or the next open quest. Nothing is passed.
- Reads: saved paths, active skill. Writes: paths, plan, and a tick `learning:one-percent:<id>:<day>`, removed on undo.

## Skill and modes
Skill switch yes, subskill yes, as a theme. No Practice/Test, no hints. The coach chat alone gives no XP.

## Build
`../STEPS.md`: S04, S04C, S04D, W06. Guide: `../changes/learn.md`.

## Done when
- Tick and undo add and remove one entry.
- `?topic=` and `?field=` both fill the form.
- General mode sends no skill name.

## Discussion points
- The daily tick is a tick, 5 XP (suggested, not decided). Other: a finished session.
- Loop stage is Practise (suggested, not decided). Other: Plan.

## Decisions

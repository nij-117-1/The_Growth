# /learn/roadmap
Status: stays as is
Address: `/learn/roadmap`

## Purpose
A person opens it to plan what to learn and what to do today.

## What is inside
Tabs, as today.
- Roadmaps: list and create. One roadmap (`/learn/roadmap/[id]`) has a list and mind map of points to tick, rename and break down, and a next-up card.
- Daily Plan: the day's plan.
- What To Do Now: a suggestion for this moment.

## Design
Phone: tabs scroll sideways, next-up buttons stacked. Desktop: buttons side by side.
```
[ Roadmaps | Daily Plan | What To Do Now ]
For Python | General    Part: [ Decorators ]
Topic: [ ..................... ]   [ Create ]
Next up: <point>      [ Learn this ] [ Test this ]
```
Blocks: Tabs page, Skill switch, Handoff, Finish panel (small).
Main button: create a roadmap. Inside one: "Learn this".
- Empty: no roadmap yet, with the create form.
- Loading: name the step and keep the input.
- Error: say what failed and what is safe, with "Try again".
- Done: a ticked point shows the small panel and the next point.

## Flow
Give a topic, create, open the first open point in Adaptive Tutor, tick it, test it.

## Connections
- Comes from: the menu, `skill-record.md`, and pages that pass `?topic=`, `?skill=`, `?sub=`.
- Goes to: `learn-a-topic.md` (`/learn/adaptive-tutor`) with the point as topic, plus skill and subskill.
- Goes to: `test.md` (`/test-yourself/mcq`) with the same.
- Reads: active skill, saved roadmaps. Writes: roadmaps, and on a tick the key `learning:roadmap:<id>:<path>`, label "Roadmap point". Unticking removes it.
- Roadmaps are also used to suggest subskills (F2).

## Skill and modes
Skill switch yes on all three tabs and on breaking down points. Subskill yes, as a theme: no stage moves. No Practice/Test, no hints.

## Build
`../STEPS.md`: S01A (ticks from chat), S04C, S04D, W06. Guide: `../changes/learn.md`.

## Done when
- A link with a topic fills the create form.
- General mode sends no skill name.
- One tick gives one entry, from screen or chat.
- "Learn this" opens the Tutor with the point filled in.

## Discussion points
- A tick shows one short line (suggested, not decided). Other: the full Finish panel.
- Roadmaps made in General mode are stored under the active skill, marked General (suggested, not decided).
- The plan tabs are added to W06 (suggested, not decided).

## Decisions

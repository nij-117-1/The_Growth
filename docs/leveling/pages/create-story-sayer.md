# Story Sayer
Status: stays as is
Address: `/create/story-sayer`
## Purpose
Open it to remember a subject as one connected story, and to recall what is due.
## What is inside
- List: stories due for recall, your stories with chapters and next review, and the start form, folded once stories exist.
- One story (`/create/story-sayer/<id>`): story, facts and Recall tabs. The person grades their own recall (Again, Hard, Good, Easy), which sets the next review. Facts and links stay exact.
- Keeps the stories and review dates per master subject.
## Design
Due first, then stories, then the start form. One column on phones with sticky tabs on a story. Desktop keeps the side column.

```
Phone                 Desktop
[Due for review]      Due for review
[Story] [Story]       [Story] [Story]
+ Start a new story   + Start a new story
```

Shared blocks: Skill switch, Finish panel, Handoff.
Main button: "Recall now" when due, else start a story.
Empty: "No stories yet" with an example. No subject shows "Choose a master subject".
Loading: name the step, such as "Writing your story". Keep typed input.
Error: say what failed and that saved stories are safe, then "Try again".
Done: Finish panel inside the Recall tab.
## Flow
1. Open the list.
2. Recall a due story, or start or extend one.
3. Grade your recall.
4. Finish panel offers a test on the same topic.
## Connections
- Comes from: the menu and skill boards. A handoff passes `?topic=` into the start form, plus `?skill=` and `?sub=`.
- Goes to: `/create/story-sayer/<id>?tab=recall` from a due card. `/test-yourself/mcq?topic=` with skill and subskill (`test.md`). `/learn` to choose a subject.
- Reads: stories for the active subject, subskills.
- Writes: a recall once per story per day, `story:<id>:<day>`, area Knowledge, `session`, and one learning note. An early recall that does not change the schedule gives 0. Starting, extending or reading gives 0.
- Whether a self-graded recall is `session` or `self` is open. Suggestion: `self` for both this and Spaced Revision (suggested, not decided).
## Skill and modes
Skill switch and subskill, starting in Skill mode. The subskill is a theme and moves no stage. No General mode for now, because stories are stored per subject (suggested, not decided). No Practice/Test. Grades are the person's own.
## Build
W05 in `../STEPS.md`, after S04D. Guide: `../changes/create.md`.
## Done when
- A linked topic arrives filled in.
- Old stories open and keep their review dates.
- Grading twice in one day gives one entry. Reading gives none.
- The Finish panel offers one next step.
## Discussion points
- XP proof for recall: `session` (create guide) or `self` (open questions suggestion).
- General mode: none now. Other option: add it with its own storage.
## Decisions

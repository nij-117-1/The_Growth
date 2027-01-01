# /work/projects
Status: stays as is
Address: `/work/projects`

## Purpose
Pick something to build and finish it.

## What is inside
Tabs.
- My Projects (`?tool=mine`): saved projects with status and comments.
- Generate (`?tool=generate`): the AI suggests ideas. `/work/projects/generate` and `?tool=ideas` redirect here.
- Blueprint (`?tool=blueprint`): the AI writes one spec.
Saved projects belong to one skill.

## Design
```
Phone                 Desktop
[Tabs]                [My Projects] [Generate] [Blueprint]
[Project card]        [card] [card]
  [Finish panel]        [Finish panel on the done card]
[Project card]
```
- Blocks: Tabs page, Skill switch (Generate, Blueprint), Finish panel, Handoff.
- Main button: Generate idea, write blueprint, or mark a project done.
- Empty: "Generate a project" link.
- Loading: names the step, typed input stays.
- Error: says what is safe, "Try again".
- Done: Finish panel on the card.

## Flow
1. Generate or write a blueprint. 2. Save. 3. Work on it. 4. Mark done. 5. Finish panel.
Next step: the next project, else the next open quest.

## Connections
- Comes from: the menu, `/work/career` with topic (`career.md`), `/dashboard` (`quest-board.md`), skill boards (`skill-record.md`), `/path`, the Project Mentor agent (`agents-and-chat.md`). After a test with no mistakes (`test.md`).
- Goes to: `/dashboard`, Generate, My Projects.
- Accepts `?topic=` for the Generate topic and Blueprint focus, plus `?skill=` and `?sub=`.
- Reads: saved projects, active skill.
- Writes: `project:<id>` when a project becomes done, session, 20 XP, with the project's own skill. Moving away from done removes it. Deleting a done project keeps it. The agent's update tool uses the same key. Generating, saving and commenting give nothing.

## Skill and modes
- My Projects: no switch; the project already has its skill.
- Generate and Blueprint: skill switch and subskill, as theme only. No stage moves.
- No Practice/Test: a project cannot be timed sensibly.
- Area Craft, proof session (suggested, not decided).

## Build
Step W06. The agent tool has no step yet (suggested: S01A, not decided). Guide: `../changes/work-money.md`.

## Done when
- Marking done on screen or in chat gives one entry. Undoing removes it. A repeat gives no second one.
- A General mode idea request sends no skill name.
- Old projects and addresses open.

## Discussion points
- Proof: proposal, session 20. Other: self tick 5, as the app cannot check the work.
- Area: proposal, Craft. Other: Life and work.

## Decisions

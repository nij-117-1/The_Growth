# Per-skill coach
Status: stays as is (not in any group, not counted in the 26)
## Purpose
A personal coach for one skill that plans practice and follows progress.
## Agents inside
- One per skill (master subject), id `builtin-coach-<skillId>`, name set by the person or "<skill> Coach". Built in code from the skill. Starts off until switched on. Memory on, untraced.
- Uses the skill's goal, the person's focus and coaching style. Not the same as the prebuilt Skill Coach (`a02-coach.md`).
## Tools
- All `skills_` tools of Skill Coach, fixed to this skill: reads no approval; writes need approval. Trees are not filtered by skill.
- `coach_tasks_list`, `coach_goal_status`, `coach_activity`: read, no approval.
- `coach_task_add`, `coach_goal_update`: write, need approval.
- No tool writes the activity log today.
- S11A adds read-only tools for rank, today's quests, time, next trial and learning notes (names not set).
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts on; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Opened from the skill board (Chat, Memory, Ask coach) with `?agent=builtin-coach-<skillId>`; its memory opens at `/agent-builder/memory?agent=`.
- Links to: `/tasks`, `/learn/milestones`, `/learn/skill-architect/<id>`, `/dashboard`; after S11A, the right training app with `?skill=`.
- Reads: the skill, its tasks, milestones, activity entries, memory. Writes: memory, skill tasks, trees, milestones, goal percent.
## XP and log
Talking gives no XP. Opening the agent gives no XP.
- It never gives XP, passes a trial, ticks a quest or shows trial tasks.
- `skills_tree_set_done` and `skills_milestone_set_status` log after S01A (shared with Skill Coach).
- It chooses the daily quests from a list made by code (`../../GAME_RULES.md`).
## Skill and subskill
Always its own skill, whichever is active. No switch. It may name a subskill; links should carry `?skill=` and `?sub=` (the `sub` part is suggested, not decided).
## Design
Same as the Chat page (`../agents-and-chat.md`). Answers stay plain chat.
## If the merge is rejected
No merge proposed. A02 does not touch it.
## Build
S01A, S07A and S09 (quests), S11A (`skill-coach.ts`).
## Done when
- It names the same three quests Today shows.
- It says when a trial looks within reach and why, without trial tasks.
- It stays untraced with the new tools.
## Discussion points
- Percent "distance to the goal": proposal is drop it once ranks exist. Other option: keep it beside ranks.
- `coach_task_add` with a finished task: proposal is it logs through S01's task path (check, as S01 names `changeTasks`). Other option: none needed.
## Decisions

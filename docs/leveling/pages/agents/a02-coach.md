# A02 Coach
Status: proposed merge A02 (Unsure; not approved)
## Purpose
Plan what to learn and practise, and keep track of it.
## Agents inside
- Skill Coach (`builtin-skill-coach`): skill trees, milestones and 1% paths. Not the per-skill coach (`skill-coach.md`).
- Study Planner (`builtin-study-planner`): roadmaps, learning tasks, what to do now.
- Topic Scout (`builtin-topic-scout`): new topics, topic of the day, 80/20 lists.
- Project Mentor (`builtin-project-mentor`): project ideas, plans and progress.
- Growth Coach (`builtin-growth-coach`): daily briefing, weekly review, practice logging.
- Merged: one Coach (id not set; suggested `builtin-skill-coach`, not decided).
## Tools
Read tools run freely. Write tools need the person's approval. No tool here writes the activity log today.
- Skill Coach reads: `skills_trees_list`, `skills_tree_get`, `skills_milestones_list`, `skills_one_percent_list`, `skills_one_percent_get`.
- Skill Coach writes: `skills_tree_create`, `skills_tree_set_done`, `skills_milestones_add`, `skills_milestone_set_status`, `skills_milestone_add_evidence`.
- Study Planner reads: `study_roadmaps_list`, `study_roadmap_get`, `study_tasks_list`, `study_now_get`; card `show_steps`.
- Study Planner writes: `study_roadmap_create`, `study_roadmap_set_done`, `study_tasks_add`, `study_tasks_set_done`, `study_now_save`.
- Topic Scout reads: `topics_saved_list`, `topics_daily_list`, `topics_pareto_list`, `topics_learned`.
- Topic Scout writes: `topics_save`, `topics_set_done`, `topics_daily_save`, `topics_pareto_save`.
- Project Mentor reads `projects_list`, `projects_get`; writes `projects_save`, `projects_comment`, `projects_update`.
- Growth Coach reads `growth_briefing`, `growth_reviews`, `practice_recent`; writes `growth_save_review`, `practice_log_session`.
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts on for Growth Coach, off for the other four; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Comes from: the agent list in Chat (`/chat/agents?agent=<id>`) and `/agent-builder/prebuilt`.
- Nothing else is passed in.
- Links to: `/learn/roadmap`, `/learn/tasks`, `/learn/skill-architect/<id>`, `/learn/milestones`, `/learn/how-to-be-1-percent`, `/learn/topic-suggestions`, `/learn/topic-of-the-day`, `/learn/pareto-topics/<id>`, `/work/projects`, `/personal/review`, `/organise/practice-log`.
- Reads and writes the same stores as those pages. Most need an active skill to save.
## XP and log
Talking gives no XP. Opening the agent gives no XP.
- S01A adds logging after `study_roadmap_set_done`, `study_tasks_set_done`, `skills_tree_set_done`, `skills_milestone_set_status`, `practice_log_session`, with the same key as the screen action, so work counts once. Unticking removes the entry.
- Practice Log is flat 20 (no judge). Creating plans, topics or projects and saving reviews earn nothing by talking.
## Skill and subskill
No switch and no Practice/Test: Chat follows the active skill. Chats and memory are kept per skill. No subskill is passed today. Tools use the active skill.
## Design
Same as the Chat page (`../agents-and-chat.md`).
## If the merge is rejected
Five agents stay listed, each with its tools. S01A logging still applies.
## Build
S01A (`planner.ts`, `coach.ts`, `growth.ts`), S12 links, S12A only if approved. Pages named above move with groups G02, G03, G21, G22.
## Done when
- The same tick on screen and in chat gives one log entry.
- After a merge: all tools present, old chats open, Growth Coach memory kept, old links reach Coach.
## Discussion points
- Size: one agent would hold over 30 tools. Proposal: merge only if tool choice stays reliable in trials. Other option: keep Growth Coach and Topic Scout separate.
- Overlap with the per-skill coach: proposal is this one works across skills (suggested, not decided). Other option: retire it in favour of per-skill coaches.
## Decisions

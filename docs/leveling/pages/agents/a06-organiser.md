# A06 Organiser
Status: proposed merge A06 (Good; not approved)
## Purpose
Keep tasks, reminders, habits and notes in order.
## Agents inside
- Task Manager (`builtin-task-manager`): due work, adding and rescheduling tasks, reminders.
- Habit and Routine Coach (`builtin-habit-coach`): habits, counters, promises and goals.
- Notes Assistant (`builtin-notes-assistant`): finds, reads, writes and appends notes.
- Merged: one Organiser (id not set).
## Tools
Write tools need approval. None deletes. None logs today.
- Read: `tasks_list`, `reminders_list`, `habits_list`, `counters_list`, `promises_list`, `notes_list`, `notes_search`, `notes_read`.
- Write, tasks: `tasks_add`, `tasks_update`, `tasks_complete`, `reminders_add`, `reminders_update`.
- Write, habits: `habits_log`, `habits_add`, `counters_log`, `counters_add`, `promises_add`, `promises_complete`.
- Write, notes: `notes_create`, `notes_append`.
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts on for Task Manager and Habit Coach, off for Notes Assistant; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Comes from: the agent list in Chat (`/chat/agents?agent=<id>`) and `/agent-builder/prebuilt`.
- Starter packs physical and general include the Habit Coach.
- Links to: `/tasks`, `/tasks/reminders`, `/tasks/daily-schedule`, `/tasks/counters`, `/tasks/promise-land`, `/personal/notes?note=<path>`.
- Reads and writes the same data as those pages, with the same locks (`../tasks.md`, `../habits.md`, `../goals.md`, `../personal-notes.md`).
## XP and log
Talking gives no XP. Opening the agent gives no XP.
- S01 logs tasks (`task:<id>:<day>`, discipline, proof `self`) and habits done through chat, as on screen. Ticks give 5, at most 30 a day.
- Logging for counters and promises in chat is not set. Notes give no XP.
## Skill and subskill
No switch and no Practice/Test: Chat follows the active skill. Chats and memory are kept per skill. No subskill is passed today. Task and habit data is not split by skill here.
## Design
Same as the Chat page (`../agents-and-chat.md`).
## If the merge is rejected
Three agents stay. S01 logging still applies.
## Build
S01 (`tasks.ts`, `habits.ts`), S12 (addresses move with G04, G05, G06 if approved), S12A only if approved.
## Done when
- A tick in chat and on screen gives one entry.
- After a merge: every tool, memory, old chats and links are kept.
## Discussion points
- Notes in the same agent as actions. Proposal: merge all three. Other option: keep Notes Assistant apart, since notes are long private text.
- Should `counters_log` and `promises_complete` log? Proposal: only if their screens do. Other option: never.
## Decisions

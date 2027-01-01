# A03 Memory and Quiz
Status: proposed merge A03 (Strong; not approved)
## Purpose
Be quizzed, on what is due or on any topic.
## Agents inside
- Memory Coach (`builtin-memory-coach`): quizzes due sets and bank questions, records the result, saves new ones.
- Quiz Master (`builtin-quiz-master`): one question at a time (multiple choice, theory, puzzle, riddle), running score in chat, saves nothing.
- Merged: one Memory and Quiz agent with "review what is due" and "quiz me on a topic" (suggested, not decided).
## Tools
- `memory_sets_due`, `memory_set_get`, `memory_questions_list`: read, no approval, not logged.
- `memory_set_grade`, `memory_set_save`, `memory_question_record`, `memory_questions_add`: write, need approval, not logged today.
- `show_quiz`: display card, no approval, not logged.
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts on for Memory Coach, off for Quiz Master; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Comes from: the agent list in Chat (`/chat/agents?agent=<id>`) and `/agent-builder/prebuilt`.
- Starter packs coding and knowledge include Quiz Master. No topic is passed in the address.
- Links to: `/remember/memory-revision/<id>`, `/remember/memory-questions`, `/test-yourself/mcq`, `/test-yourself/theoretical`, `/think/puzzle`, `/think/riddle`.
- Reads and writes the memory sets and question bank of the Review pages (`../review.md`).
## XP and log
Talking gives no XP. Opening the agent gives no XP.
- S01A logs after `memory_set_grade` and `memory_question_record` with the same key as the screen. One entry per quiz day, not one per answer (`../../GAME_RULES.md`, `../../MERGE_MAP.md` G24).
- S11A: ending a Quiz Master exercise sends it to the separate judge, logged once per chat and day.
## Skill and subskill
No switch and no Practice/Test: Chat follows the active skill. Chats and memory are kept per skill. No subskill is passed today. Subskill matching for chat exercises is not set.
## Design
An "End exercise" button, then the Finish panel with "Judged by AI" under the last message (place not set).
## If the merge is rejected
Both stay. Both still log (S01A) and Quiz Master still gets the judged exercise.
## Build
S01A (`memory.ts`), S11A (Quiz Master in `explore.ts`), S12A only if approved.
## Done when
- Reviewing on screen and in chat gives one entry.
- Ending one exercise twice in a day logs once.
- After a merge: all tools present, Memory Coach memory kept, old links work.
## Discussion points
- Right answers are known, so should the judge grade a quiz? Proposal: follow S11A. Other option: code counts the score.
- Quiz card answers reveal on screen. Other option: hide them until the exercise ends (a Test-like quiz).
## Decisions

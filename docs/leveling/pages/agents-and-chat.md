# Agents and chat
Status: stays as is (the agent list changes only if A01 to A08 in `../MERGE_DECISIONS.md` are approved)
Address: `/chat`, `/agent-builder`
## Purpose
Talk to a helper from anywhere, and build or manage the agents you talk to.
## What is inside
Chat:
- `/chat`: redirects to `/chat/agents` and keeps the query. An old `?session=` goes to `/chat/tutor`.
- `/chat/agents`: one chat for prebuilt, own, shared, personal and remote agents and each skill's coach. Keeps chats and memory per active skill.
- `/chat/tutor`, `/chat/personas`: old addresses that redirect into Chat.

Agent Builder (sidebar groups):
- `/agent-builder`: sends admins, and people with no shared agent, to `/agent-builder/setup`; others to Chat.
- Build: `setup` (My agents, with `setup/new` and `setup/[agentId]` for admins, and `setup/build`), `by-skill`, `prebuilt`, `prompts`, `skills` (agent abilities, not a person's skill), `a2a`.
- Use: `memory`, `profile` (`profile.md`, "My profile"), `subject` (skill notes), `dashboard` (noticeboard).
- Admin: `admin-approvals`, `traces`.
- `/agent-builder/chat`: old address, redirects to Chat.

Each keeps its current files. Own agents people built do not change.
## Design
Chat keeps the full height of the window. Agent Builder keeps its sidebar (drawer on phone) and current layouts.
```
Desktop                          Phone
┌ chats ┬ conversation ───┐      ┌ header, agent ┐
│       │ [Finished panel]│      │ conversation  │
│       │ [message] [Send]│      │ [message]     │
└───────┴─────────────────┘      └───────────────┘
```
Shared block: the Finish panel with "Judged by AI", only for a judged exercise (S11A; where it shows is not set). Main button: send. Empty, loading and error states stay as today. An ended exercise shows the panel under the last message.
## Flow
Pick an agent, talk, let tools act. For Sparring Partner, Interview Coach, Quiz Master or Language Tutor, the person ends the exercise, a separate judge reads it, and it is logged once per chat and day.
## Connections
- Comes from: top bar and drawer. `/skills` and skill boards pass the coach id (`?agent=`) (`skills.md`). Other apps link with `?agent=`. Links into training apps from the coach carry `?skill=`.
- Goes to: `/agent-builder/setup` and other builder pages; training apps named by the coach (`?skill=`).
- Reads: active skill, agent memory, `profile.md`, skill notes. The skill coach gets read-only rank, today's quests, time, next trial and learning notes (S11A).
- Writes: chats and memory. Agent tools that finish work write the log with the same key as the screen action (S01, S01A), for example `task:<id>:<day>` (`tasks.md`, `habits.md`, `goals.md`, `review.md`). An approved tool call logs for the person who started the chat, never the admin.
- XP: talking gives none. A judged exercise gives XP by `../GAME_RULES.md`. The log key, area, difficulty and skill are not set; suggested `chat:<sessionId>:<day>`, agent's area, Normal, active skill (suggested, not decided).
## Skill and modes
No switch: Chat already follows the active skill. No Practice/Test. Building agents and prompts is not training and gives no XP.
## If the merge is rejected
All agents stay listed. Logging, coach tools and judged exercises still happen.
## Build
S01, S01A (tool logging), S11A (coach, ending exercises), S12 (links to moved addresses), S12A (agent merges only if approved). Guide: `../changes/platform.md`.
`setup/build/page.tsx` is on disk but ignored by git (the `build/` line in `.gitignore`), so it is not committed. `../changes/platform.md` calls it missing. No step yet.
## Done when
- The same action on screen and in chat gives one log entry. Only talking gives 0 XP.
- Ending one exercise twice on one day logs once.
- The coach names the same three quests as Today, and never shows trial tasks or gives XP.
- After an approved merge, old chats, memory, `?agent=` links and tools remain.
## Discussion points
- Time on chat pages: proposal is only during an exercise. Other option: never.
- Two profiles: proposal is two texts, with "My profile" renamed "Agent background". Other option: one text with Profile (`profile.md` in this folder).
- Coach's percent "distance to the goal": proposal is drop it once ranks exist. Other option: keep it beside ranks.
- Per-person agent switches, models and prompts on merge: proposal is add to S12A. Other option: reset them.
- `.gitignore`: proposal is add an exception and commit the build page. Other option: remove the links and the card builder.
## Decisions

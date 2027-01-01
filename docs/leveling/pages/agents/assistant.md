# Assistant
Status: stays as is (in no group)
## Purpose
The plain chat for everyday questions, used when nothing else is chosen.
## Agents inside
- Assistant (`builtin-assistant`): answers clearly and says when unsure. Default agent, always on, untraced.
## Tools
- No app tools. Canvas tools when a chat has the canvas on (write, no approval).
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts off; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Comes from: the agent list in Chat (`/chat/agents?agent=<id>`) and `/agent-builder/prebuilt`.
- Opens by default in Chat unless the person set another. Passes nothing, links nowhere of its own. Writes chats only.
## XP and log
Talking gives no XP. Opening the agent gives no XP.
## Skill and subskill
No switch and no Practice/Test: Chat follows the active skill. Chats and memory are kept per skill. No subskill is passed today.
## Design
Same as the Chat page (`../agents-and-chat.md`).
## If the merge is rejected
Not part of a merge.
## Build
No step of its own. `../../changes/platform.md`.
## Done when
- It stays the default when the person has not chosen another agent.
- No agent group includes it.
- Its chats stay out of admin traces.
- Chat opens and works as today; no log entry is written.
## Discussion points
- Should it route people to other agents? Proposal: no change (suggested, not decided). Other: suggest the matching agent.
## Decisions

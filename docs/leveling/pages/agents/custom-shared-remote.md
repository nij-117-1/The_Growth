# User-built, shared and remote agents
Status: stays as is (not counted in the 26)
## Purpose
Agents that people or admins add themselves.
## Agents inside
- Own (personal), id `my-...`: a person's instructions, model settings, start form, optional canvas. Visible only to its owner. Untraced.
- Shared (saved): made by an admin, with MCP tools, sub-agents, skills, cards, memory, profile, dashboard, as allowed. A persona is talk only.
- Remote (A2A): another service's agent. Admins add them. Chat only: no app memory, canvas or cards.
## Tools
- Own: only canvas tools (`canvas_read`, `canvas_search` read; `canvas_edit`, `canvas_write` write, no approval).
- Shared: MCP tools set per agent; approval per tool is none, user, admin or both. Whether they write depends on the server. Memory and dashboard tools by what the admin allowed. Custom cards only show data.
- Remote: its tools run elsewhere; this app cannot tell whether they read or write. It may ask for input in chat.
- Nothing here writes the activity log today.
## Connections
- Comes from: Chat, `/agent-builder/setup`, `/agent-builder/a2a`, and `?agent=<id>`.
- Links to: whatever a reply links to. A message goes to the remote service for A2A agents.
- Reads and writes: `agents.json`, `a2a-agents.json`, personal agent data, chats, memory.
## XP and log
Talking gives no XP. Opening the agent gives no XP. Building or testing an agent gives no XP. S11A's judged exercise covers only four prebuilt agents, not these. An approved tool call acts for the person who started the chat, never the admin.
## Skill and subskill
Follow the active skill like other agents; a person can turn one off per skill. No subskill, no Practice/Test.
## Design
Same as the Chat page (`../agents-and-chat.md`).
## If the merge is rejected
Not part of any group. Agent merges do not change them.
## Build
No step. `../../changes/platform.md`. `/agent-builder/setup/build` is on disk but ignored by git (see `../agents-and-chat.md`).
## Done when
- Old agents, chats and memory work as before after all steps.
- A merge of prebuilt agents does not break sub-agent or starter settings.
## Discussion points
- MCP tools that finish app work cannot log. Proposal: leave unlogged (suggested, not decided). Other option: a logging rule per tool.
- Judged exercises for own agents: proposal none. Other option: allow "End exercise" for any agent.
## Decisions

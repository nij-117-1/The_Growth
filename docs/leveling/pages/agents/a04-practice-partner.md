# A04 Practice Partner
Status: proposed merge A04 (Good; not approved)
## Purpose
Rehearse a conversation that matters.
## Agents inside
- Sparring Partner (`builtin-sparring-partner`): debate, negotiation or hard conversation in character; review on "stop".
- Interview Coach (`builtin-interview-coach`): mock interview with feedback and a score out of 10 after each answer, shown in chat only.
- Merged: one Practice Partner with Interview as a scenario (suggested, not decided).
## Tools
- Sparring Partner has no app tools.
- `interview_list_profiles`, `interview_read_history`: read, no approval, not logged.
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts off for Sparring Partner, on for Interview Coach; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Comes from: the agent list in Chat (`/chat/agents?agent=<id>`) and `/agent-builder/prebuilt`.
- Starter packs: communication (Sparring), career (Interview). No scenario is passed in the address.
- Links to: `/communicate/debate`, `/communicate/negotiation`, `/work/interview` for scored, saved sessions.
- Reads: interview profiles and history. Writes: chats and memory only. Chat scores are not saved to a profile.
## XP and log
Talking gives no XP. Opening the agent gives no XP.
- A finished exercise is judged by a separate call (S11A), once per chat and day. Talking alone gives 0.
- Log key, area, difficulty and skill are not set; suggested `chat:<sessionId>:<day>`, area People for sparring, Normal, active skill (suggested, not decided).
## Skill and subskill
No switch and no Practice/Test: Chat follows the active skill. Chats and memory are kept per skill. No subskill is passed today. Subskills for exercises are not set.
## Design
An "End exercise" button and the Finish panel with "Judged by AI" under the last message. Calm tone if the person stops a hard conversation.
## If the merge is rejected
Both stay. Both still get the judged exercise.
## Build
S11A (`explore.ts`; also update "This chat does not save scores"), S12A only if approved. The button sits in `components/chat/`, which no step owns yet.
## Done when
- Ending one exercise twice in a day logs once; only talking gives 0 XP.
- The judge is not the chatting agent.
- After a merge: interview tools and memory kept, old links work.
## Discussion points
- Merging a strict interviewer with an in-character opponent. Proposal: one agent with scenarios. Other option: keep two.
- In-chat score out of 10 beside the judge's result. Proposal: remove the chat score. Other option: keep both.
## Decisions

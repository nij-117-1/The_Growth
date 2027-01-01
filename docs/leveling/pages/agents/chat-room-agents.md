# Chat room agents
Status: stays as is (separate from Chat, not counted in the 26)
## Purpose
Several agents and the person talk in one shared room.
## Agents inside
- Starters in code: Facilitator (`room-starter-facilitator`), Sceptic (`room-starter-sceptic`), Optimist (`room-starter-optimist`), Teacher (`room-starter-teacher`).
- Also own and shared agents marked room-eligible or persona. Prebuilt and remote agents cannot join.
## Tools
- No tools ever run in rooms. The app itself picks a speaker (light model or random), writes summaries and a catch-up.
- Writes: rooms and messages. Nothing needs approval and nothing is logged.
## Connections
- Comes from: `/communicate/chat-rooms` (`../communicate-chat-rooms.md`). The room holds the participant ids and topic.
- Links to: its own room pages only. No topic or skill travels.
- Reads: agent definitions, model profile. Own agents and starters use the person's Chat model; shared agents use their own.
## XP and log
None. Talking gives no XP and rooms have no ended exercise.
## Skill and subskill
None: no switch, subskill or Practice/Test.
## Design
Not the Chat page: see `../communicate-chat-rooms.md`.
## If the merge is rejected
Not part of any group.
## Build
S04 marks the address in `loop.ts`. Guide: `../../changes/communicate.md`.
## Done when
- Rooms work as before and write no log entry.
- A removed agent gives a clear message.
## Discussion points
- "End exercise" for rooms: proposal none (suggested, not decided). Other: judge a room debate.
## Decisions

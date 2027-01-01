# /communicate/chat-rooms
Status: stays as is
Address: `/communicate/chat-rooms`

## Purpose
Talk in a group with several agents.

## What is inside
- Room list: your rooms with topic, people and turn mode. Open, delete or start a room.
- One room (`/communicate/chat-rooms/[roomId]`): group talk, catch up, download, edit, raise your hand, run a round.
- New room (`/communicate/chat-rooms/new`) and edit (`/communicate/chat-rooms/[roomId]/edit`): setup forms, no change.

## Design
```
Phone             Desktop
[New room]        [Rooms list                 ] [New room]
[Room]            Inside a room:
[Room]            [Messages                   ]
                  [Input, round, raise hand   ]
```
- Blocks: none of the leveling blocks. No Finish panel, switch or XP.
- Main button: new room on the list, send in a room.
- Empty: no rooms yet, with "New room".
- Loading and error: as today. A failure says what is safe and offers a retry.
- Done: a room has no finish point.

## Flow
1. Open the list. 2. Open or make a room. 3. Talk. Leave at any time. No next step is offered.

## Connections
- Comes from: the menu, search.
- Goes to: its own room pages only. No topic, skill or subskill is passed.
- Reads: rooms and agents (see `agents-and-chat.md`).
- Writes: rooms and messages. Nothing to the activity log.
- In `loop.ts` it is marked as having no loop stage.

## Skill and modes
None. It is chat, and talking gives no XP. The chat-exercise judge covers only Sparring Partner, Interview Coach, Quiz Master and Language Tutor. No Practice/Test: nothing is finished.

## Build
Step S04 for the `loop.ts` entry. No W card owns `features/chat-rooms`; no other step yet. Guide: `../changes/communicate.md`.

## Done when
- The list and old rooms work as before.
- No log entry is ever written from rooms.
- The address has its `loop.ts` entry, so the address test passes.

## Discussion points
- XP: proposal, none and no Finish panel (suggested, not decided). Other: an "End exercise" with a judge, as for the four named agents.

## Decisions

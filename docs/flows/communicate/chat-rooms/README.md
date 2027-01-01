# Chat rooms

## Summary

A chat room is one shared conversation. The person sets a topic, names themself, and picks up to six AI agents to join. Each agent has its own instructions and its own model. The person talks in the room, and the agents reply in turn. Each round asks up to the room's turn limit (one to eight replies). The speaker is picked by a small model ("Router") or at random ("Random"). When the person names an agent with "@", that agent answers first. The person can raise a hand to speak next, or stop a round. The room keeps its messages, and can write a catch-up brief or a Markdown download of the conversation.

The catalogue line is "Group talks with several agents and you."

## Where it is reached

- Navigation: the Communicate board, group "Practise" (`webui/src/features/navigation/lib/app-categories.ts`).
- Main URL: `/communicate/chat-rooms`. The route group `(authenticated)` is not in the URL.
- Old address: `/chat/rooms` and everything under it redirects permanently to `/communicate/chat-rooms` (`webui/next.config.ts`).
- Pages:
  - `/communicate/chat-rooms`: the list of rooms.
  - `/communicate/chat-rooms/new`: create a room.
  - `/communicate/chat-rooms/<roomId>`: one room (the conversation).
  - `/communicate/chat-rooms/<roomId>/edit`: change a room.
- Page files: `webui/src/app/(authenticated)/communicate/chat-rooms/` (`page.tsx`, `new/page.tsx`, `[roomId]/page.tsx`, `[roomId]/edit/page.tsx`).
- API route (not a page): `POST /api/chat-rooms/<roomId>/turn`, file `webui/src/app/api/chat-rooms/[roomId]/turn/route.ts`. The room screen calls it once per reply.

## Sub-apps, tabs, and modes

This app has no tabs. It has four pages and three round modes:

- **Room list** (`/communicate/chat-rooms`): the person's rooms, newest first. Purpose: open or delete a room.
- **New room** (`/communicate/chat-rooms/new`): the room form. Purpose: create a room.
- **Room** (`/communicate/chat-rooms/<roomId>`): the conversation. Purpose: talk and run rounds.
- **Edit room** (`/communicate/chat-rooms/<roomId>/edit`): the same form, filled in. Purpose: change topic, people, jobs, and turn settings.
- **Router** mode (a setting on the room): a small model picks the next speaker, or hands the floor to the person.
- **Random** mode (a setting on the room): each agent speaks in random order, never twice in a row. No model picks.
- **Catch me up** (a button in the room): a written brief of the room. It is a separate action, not a mode.

## Access

- The pages sit in the `(authenticated)` route group, inside the Communicate layout.
- Every server action calls `validateIdentity()`. The room is read from the person's own data only, so one person cannot open another person's room.
- The API route checks the signed-in person (`currentUsername`) and returns 401 without one.
- The room pages return "not found" for a room id that is not a UUID, or a room that does not exist for this person.

## Exits and outcomes

- **New room** / **Start room**: creates the room and opens it.
- **Save room** (edit): saves the changes and opens the room.
- **Cancel** (on the form): returns to the room or the list.
- **Delete** (in the list): two presses; removes the room and its messages.
- **Download** (in the room): downloads the conversation as a Markdown file.
- **Catch me up**: shows a brief above the conversation.
- **Outcome**: a saved room with its messages. Agent replies and brief texts are AI-generated. No activity record is written by this app.

## Open questions

- The agents' own API keys are used for their replies. They stay on the server (the screens get only model names). This was read from `lib/room-agents.ts` and `lib/room-turn.ts`.
- Closing the page during a round was not run. The code stops a round through an abort signal from the screen. A reply already being written on the server is saved, and it appears after a refresh (the screen's notice says so).
- When a room is deleted, the code sets its message file to an empty list (`removeRoom` in `lib/room-store.ts`); it does not delete the file. Not run.
- Not run here: phone layout, and the live agent output.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, AI calls, and the API route.
- [flow.md](flow.md): the numbered steps and the four page specs.
- [design.md](design.md): layout, patterns, colour roles, and exceptions to the UI rules.
- [data.md](data.md): stored records, fields, and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Related apps: [Everyday Conversations](../everyday-talk/README.md) and [Real situations](../real-situations/README.md) (both practise a conversation with the AI), and [Hard conversation](../hard-conversation/README.md).

Architecture of the whole web app: [webui architecture](../../../webui/architecture.md).

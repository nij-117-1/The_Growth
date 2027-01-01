# Chat rooms: architecture

## The parts

- **Page: room list**: `webui/src/app/(authenticated)/communicate/chat-rooms/page.tsx`. Server component. Sets the page title, reads the person's rooms, and turns them into list items (with the time formatted in English).
- **Page: new room**: `.../chat-rooms/new/page.tsx`. Server component. Reads the agent options for the person and renders the form with the person's username as the default name.
- **Page: room**: `.../chat-rooms/[roomId]/page.tsx`. Server component. Checks the room id format, reads the room, its messages, the model names of its agents, and the helper model name, then renders the room view.
- **Page: edit room**: `.../chat-rooms/[roomId]/edit/page.tsx`. Server component. Reads the room and the agent options. It keeps an agent that is no longer eligible in the list, so the person can remove it.
- **List screen**: `webui/src/features/chat-rooms/components/rooms-list.tsx`. Client component. Shows the page header with "New room", the empty state, the rooms, and the two-step delete.
- **Form**: `webui/src/features/chat-rooms/components/room-form.tsx`. Client component. Used for both new and edit. Holds the title, topic, mode, turn limit, the person's own details, the picked agents, and their jobs. Shows a summary panel.
- **Room screen**: `webui/src/features/chat-rooms/components/room-view.tsx`. Client component. Holds the messages, the round state, the draft, the floor state (the "raise hand"), and the brief. It runs a round by calling the API route once per reply.
- **Room model (pure rules)**: `webui/src/features/chat-rooms/lib/room-model.ts`. No I/O. Types, limits, draft checks, @-mention parsing, the pending mention, the random pick, the router answer parser, the router prompt, the speaker's messages and system prompt, the summary rule, the transcript, and the Markdown export.
- **Turn runner**: `webui/src/features/chat-rooms/lib/room-turn.ts`. Server-only. Picks the speaker, asks that agent's model for a reply, saves it, and refreshes the summary. It also writes the catch-up brief. It holds the `RoomError` class (an error with an HTTP status).
- **Agents for rooms**: `webui/src/features/chat-rooms/lib/room-agents.ts`. Server-only. Lists the agents a person may add, and builds the speaker (its model, key and address) for a turn. Starter personas come from `lib/starter-personas.ts`.
- **Room store**: `webui/src/features/chat-rooms/lib/room-store.ts`. Server-only. Reads and writes the room list and each room's messages in the person's data.
- **Server actions**: `webui/src/features/chat-rooms/actions/room-actions.ts`. `createChatRoom`, `updateChatRoom`, `deleteChatRoom`, `postRoomMessage`, `loadRoomMessages`, `catchUpChatRoom`. Each checks the person first and returns a `{ ok, error }` result.
- **API route**: `webui/src/app/api/chat-rooms/[roomId]/turn/route.ts`. POST only. Runs one turn and returns the result as JSON, or the status and message of the error.
- **Shared pieces**: the agent-builder store and personal store (where saved and personal agents come from), `webui/src/features/ai/lib/llm.ts` (the person's model profiles, the per-minute limit, and the helper model), and `webui/src/features/learning/explainer/components/` (shared UI parts).

## Server and browser split

- **Browser**: the form values, the round loop, the draft, the floor and hand state, the brief on screen, the download, and the two-step delete.
- **Server**: every model call, the identity check, the choice of speaker, the saved messages and rooms, the summary, and the agent keys. The browser receives agent model names but never an API key.
- **Why it matters**: each agent is called with its own key and address on the server. The browser asks for one turn at a time, so a round can be stopped between replies.

## Request paths

```
Create a room (New room → Start room)
  → createChatRoom(draft) → identity → roomDraftProblem → roomAgentOptions (server's own agent list)
  → participants rebuilt from the server's list (name, avatar, about, job)
  → addRoom → revalidate the list → browser opens the room

Post a message (Send)
  → postRoomMessage(roomId, text) → identity → length check → getRoom
  → message saved with @-mentions found by name → browser adds it, then starts a round

Run a round ("Next round", or after a message)
  → browser loops up to the turn limit:
      POST /api/chat-rooms/<roomId>/turn
        → currentUsername → runRoomTurn:
            chooseSpeaker: pending @-mention (if it is in the room) → else Random pick or Router (light model)
            if the answer is "user": return { kind: "user" } (the floor goes to the person)
            roomSpeaker(agent) → takeAiCallSlot → model call (agent's own client, max 320 tokens)
            save the reply → refreshSummary (only when enough older messages have built up)
        → returns { kind: "agent", message } or { kind: "user" }
      the browser adds the message or sets the floor, and stops at "user"

Catch me up
  → catchUpChatRoom(roomId) → identity → catchUpRoom → light model brief → text

Edit a room
  → updateChatRoom → identity → participants rebuilt → updateRoom (keeps messages)

Delete a room
  → deleteChatRoom → identity → removeRoom → revalidate the list
```

## Connections to other apps

- **Agent builder** (`webui/src/features/agent-builder/`): the saved agents and the person's own (personal) agents come from there. An agent must be marked as eligible for rooms (`chatRoomEligible`) or be a persona to be listed.
- **Chat** (the one-to-one chat at `/chat`): the starter personas and the fallback model come from the chat page's model choice (`resolveProfile` for the `/chat` page key).
- **Settings > AI**: a person with no model profile gets the message "Add a model profile in Settings > AI first." for catch-up.

## AI and external calls

- **Agent reply** (one per turn): the agent's own model, address and key. The system prompt has the agent's instructions, the room's topic, the person's name and profile and task, the other agents and their jobs, and the rules (speak only as the agent, under about 120 words, build on a point, do not claim to use tools). The agent sees the messages as user turns with the speaker's name, and its own earlier lines as its own turns. Limit: 320 output tokens. Timeout 90 seconds, one retry.
- **Router** (when the room is in Router mode and no @-mention is waiting): the light model is asked for one participant id, or "user". It sees the topic, the roster, the last speaker, and the last six messages (each cut to 400 characters). Its output is limited to 20 tokens. Temperature 0. If the answer is unclear, or no light model is set, a random agent is chosen instead.
- **Summary** (when older messages have built up): the light model (or the agent's own model if no light model is set) writes a summary in three parts ("What has been agreed", "Open disagreements", "Open questions"), under about 350 words. Failures are logged and not shown.
- **Catch-up** (on request): the light model writes a brief in five parts ("Where it stands", "Who said what matters", "Disagreements", "Questions still open", "A useful next step"), under about 300 words. Requires a light model.
- **Per-minute AI limit**: each agent reply uses one call slot (`takeAiCallSlot`). The route returns 429 when the limit is reached.
- **What user data is sent**: the room topic, the person's name, profile and want, the agents' details, and the messages. The screen says: "Agent replies and catch-ups are AI-generated. Each turn sends the room's messages to the agent's model provider."
- **What the person sees on failure**: the route sends a short message with the status (for example "The room could not reply. Try again."), and the screen shows it in its error line. For a network failure: "Could not reach the room. Check your connection and try again.". The route returns 401 "Unauthorized" when signed out.
- **eu-compliance-review applies**: personal text goes to each agent's model provider, and the messages stay on the person's account.

## Open questions

- Each agent's reply is sent to that agent's own model provider. The room page shows a notice that each turn sends the room's messages to the provider. The code has no separate consent step before the first turn.
- The helper model is the person's light model. If none is set, the router falls back to random, and the summary uses the speaker's model.

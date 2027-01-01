# Chat rooms: requirements

Status meanings: **Built** (the code does it), **Partial** (the code does part of it), **Not built** (asked for but missing), **Unknown** (the code exists but was not run or fully traced here).

## Functional requirements

- **chat-rooms-FR-01**: The person sees their own rooms, newest first, with a "New room" button.
  - Status: Built.
  - Acceptance: with two rooms, the list shows both, the one updated last is first; with none, "No rooms yet" and "Start your first room" appear.
  - Source: `webui/src/app/(authenticated)/communicate/chat-rooms/page.tsx`; `webui/src/features/chat-rooms/components/rooms-list.tsx`; `lib/room-store.ts` (`listRooms`).

- **chat-rooms-FR-02**: The person creates a room with a name (required, up to 80 characters), an optional topic (up to 500 characters), up to six agents, a turn mode, and replies per round (1 to 8).
  - Status: Built.
  - Acceptance: leave the name empty; "Give the room a name." is shown and nothing is saved. Enter nine turns; "Turns per round must be a whole number from 1 to 8." is shown.
  - Source: `webui/src/features/chat-rooms/components/room-form.tsx`; `lib/room-model.ts` (`roomDraftProblem`, `LIMITS`); `actions/room-actions.ts` (`createChatRoom`).

- **chat-rooms-FR-03**: The room cannot have more than six agents, and each agent can be picked once.
  - Status: Built.
  - Acceptance: pick a seventh agent; "A room can have up to 6 agents." appears. Pick the same agent twice; "Each agent can be picked once." appears.
  - Source: `lib/room-model.ts` (`roomDraftProblem`); `room-form.tsx`.

- **chat-rooms-FR-04**: The person's name is required (up to 60 characters); the profile (up to 500 characters) and the "what you want" task (up to 300 characters) are optional.
  - Status: Built.
  - Acceptance: an empty name shows "Give yourself a name for this room."; a 61-character name shows "Keep your name under 60 characters.".
  - Source: `lib/room-model.ts` (`roomDraftProblem`, `LIMITS`).

- **chat-rooms-FR-05**: The server uses only the agents it allows for this person. The browser's picks are rebuilt on the server.
  - Status: Built.
  - Acceptance: the saved participants carry the name, avatar, and job from the server's agent list.
  - Source: `actions/room-actions.ts` (`createChatRoom`, `updateChatRoom`); `lib/room-agents.ts`.

- **chat-rooms-FR-06**: The person sends a message, and the room's agents reply in turn, up to the replies-per-round number.
  - Status: Built.
  - Acceptance: send "Should we launch?"; the message appears; agent replies appear one at a time, each labelled "· AI-generated", and the round status shows "Reply 1 of 3: an agent is writing..." while it runs.
  - Source: `room-view.tsx` (`sendMessage`, `runRound`); `app/api/chat-rooms/[roomId]/turn/route.ts`; `lib/room-turn.ts` (`runRoomTurn`).

- **chat-rooms-FR-07**: A message with "@" and an agent's name makes that agent reply first.
  - Status: Built.
  - Acceptance: type "@" and the name of an agent; that agent is the next speaker.
  - Source: `lib/room-model.ts` (mention parsing, the pending mention); `lib/room-turn.ts` (`chooseSpeaker`).

- **chat-rooms-FR-08**: In Router mode, a small model picks the next speaker, or hands the floor to the person. Without a light model, or with an unclear answer, a random agent is chosen.
  - Status: Built (the light model is the person's setting; the fallback path was read, not run).
  - Acceptance: with no light model set, the round still picks an agent.
  - Source: `lib/room-turn.ts` (`chooseSpeaker`); `lib/room-model.ts` (router prompt and answer parser).

- **chat-rooms-FR-09**: In Random mode, each agent speaks in random order, never twice in a row, and no model is used to pick.
  - Status: Built.
  - Acceptance: with two agents, the same agent never speaks twice in a row in one round.
  - Source: `lib/room-model.ts` (random pick, `pool` excludes the last speaker when there is more than one).

- **chat-rooms-FR-10**: "Raise hand" asks to speak next. The reply being written finishes first, then the floor goes to the person with "It is your turn. Type your message.".
  - Status: Built.
  - Acceptance: press "Raise hand" during a round; the notice "Your hand is up. The agent that is speaking will finish, then it is your turn." appears.
  - Source: `room-view.tsx` (`handRef`, `floorUser`, the raised-hand notice).

- **chat-rooms-FR-11**: "Stop" ends the round after the reply being written.
  - Status: Partial (the screen stops waiting; the reply being written on the server is saved and appears after a refresh; the screen says so). Not run.
  - Acceptance: press "Stop" during a round; "Stopped. A reply that was already being written will appear when you refresh the page." appears.
  - Source: `room-view.tsx` (abort handling, `stopped`).

- **chat-rooms-FR-12**: "Next round" runs a round without a new message. It is disabled with no messages.
  - Status: Built.
  - Acceptance: with no messages, "Next round" is disabled; after one message, pressing it asks the agents for replies.
  - Source: `room-view.tsx`.

- **chat-rooms-FR-13**: "Ask {name}" puts "@name" into the composer, without sending.
  - Status: Built.
  - Acceptance: press "Ask {name}"; the composer contains "@name" and nothing is sent.
  - Source: `room-view.tsx`.

- **chat-rooms-FR-14**: "Catch me up" writes a brief of the room in five parts (where it stands, who said what matters, disagreements, questions still open, a useful next step). It needs a light model.
  - Status: Built (the model output was not run).
  - Acceptance: with a light model set, the "Catch-up (written by AI)" section appears; with none, the person sees "Add a model profile in Settings > AI first.".
  - Source: `actions/room-actions.ts` (`catchUpChatRoom`); `lib/room-turn.ts` (`catchUpRoom`).

- **chat-rooms-FR-15**: "Download" saves the conversation as a Markdown file.
  - Status: Built.
  - Acceptance: press "Download"; a ".md" file with the room's name is saved.
  - Source: `room-view.tsx`; `lib/room-model.ts` (Markdown export).

- **chat-rooms-FR-16**: Edit changes the topic, people, jobs, and turn settings, and keeps the messages.
  - Status: Built.
  - Acceptance: change the topic and save; the room opens; the earlier messages are still there.
  - Source: `webui/src/app/(authenticated)/communicate/chat-rooms/[roomId]/edit/page.tsx`; `actions/room-actions.ts` (`updateChatRoom`); `lib/room-store.ts` (`updateRoom`).

- **chat-rooms-FR-17**: Delete asks first (two presses) and removes the room and its messages.
  - Status: Built (the message file is emptied, not deleted).
  - Acceptance: the first press shows "Confirm delete of {title}"; the second removes the room from the list.
  - Source: `rooms-list.tsx`; `actions/room-actions.ts` (`deleteChatRoom`); `lib/room-store.ts` (`removeRoom`).

- **chat-rooms-FR-18**: A message over 4000 characters is refused with "Keep a message under 4000 characters.".
  - Status: Built.
  - Acceptance: send a 4001-character message; the error shows and nothing is saved. The draft is kept.
  - Source: `actions/room-actions.ts` (`postRoomMessage`); `room-view.tsx` (`sendMessage`).

- **chat-rooms-FR-19**: Every action and the turn route check the signed-in person first. Without a session, the route returns 401.
  - Status: Built.
  - Acceptance: call `POST /api/chat-rooms/<id>/turn` with no session; the response is 401 "Unauthorized".
  - Source: `app/api/chat-rooms/[roomId]/turn/route.ts` (`currentUsername`); `actions/room-actions.ts` (`validateIdentity`).

- **chat-rooms-FR-20**: A room id that is not a UUID, or a room that is not the person's, shows "not found".
  - Status: Built.
  - Acceptance: open `/communicate/chat-rooms/not-a-uuid`; the page is not found.
  - Source: `[roomId]/page.tsx`; `[roomId]/edit/page.tsx`.

- **chat-rooms-FR-21**: The turn route returns status codes: 401 when signed out, 404 for a missing room, 429 at the per-minute AI limit, 400 for a bad request, and 500 for other failures, each with a short message.
  - Status: Built (read from code; not run against each case).
  - Acceptance: the screen shows "The room could not reply. Try again." for a failed turn and "Could not reach the room. Check your connection and try again." for a network failure.
  - Source: `app/api/chat-rooms/[roomId]/turn/route.ts`; `lib/room-turn.ts` (`RoomError`); `room-view.tsx`.

- **chat-rooms-FR-22**: The room shows each agent's model name, and never its key.
  - Status: Built.
  - Acceptance: the People panel shows "Model: {model}" or "not set"; no key appears in the page.
  - Source: `room-view.tsx` (`People`); `lib/room-agents.ts`.

## Non-functional requirements

- **chat-rooms-NFR-01 (accessibility)**: The people list and the log are labelled; the round status and errors are announced; the form's saving status is announced; icon-only delete buttons have accessible names.
  - Status: Partial (read from code; not tested with assistive tools or at phone widths).
  - Source: `room-view.tsx` (`aria-label`); `rooms-list.tsx` (`role="alert"`); `room-form.tsx`; `two-tap-delete-button.tsx`.

- **chat-rooms-NFR-02 (language)**: All on-screen text is English.
  - Status: Built.
  - Source: `webui/src/features/chat-rooms/` string literals.

- **chat-rooms-NFR-03 (privacy of AI use)**: The room shows a notice that each turn sends the room's messages to the agent's model provider. The person's name, profile and task are sent to the model.
  - Status: Built.
  - Source: `room-view.tsx` (the notice); `lib/room-model.ts` (system prompt).

- **chat-rooms-NFR-04 (retention)**: Rooms and messages are kept until the room is deleted. Messages have no cap in the code; rooms have no cap.
  - Status: Built (no cap is a gap to note, not a requirement met).
  - Source: `lib/room-store.ts`.

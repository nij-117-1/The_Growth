# Chat rooms: data

The app keeps a list of rooms per person, one message file per room, and the room's summary inside its room record. Nothing is sent to a shared store. Every record lives in the person's own data folder and is read and written through the user-data store under a file lock.

## 1. Room list (`chat-rooms`)

- **Name**: the room index.
- **Storage**: user data namespace `chat-rooms`, in the person's data folder (`<USER_DATA_DIR>/<username>/chat-rooms.json`; `USER_DATA_DIR` defaults to a `user-data` folder under `DATA_DIR`).
- **Owner key**: the username from the session.
- **Shape**: a list of room records, newest first when read (sorted by `updatedAt`).
- **Written by**: create, edit, delete, a new message (to bump `updatedAt`), and a summary save.

## 2. Room record (inside the list)

- **id**: text, a UUID made by the server. Required: yes.
- **title**: text, up to 80 characters. Required: yes.
- **topic**: text, up to 500 characters (may be empty).
- **mode**: "router" or "random".
- **turnLimit**: a whole number from 1 to 8 (default 3).
- **user**: the person's own details in the room: name (up to 60 characters), avatar (up to 4 characters, default 🙂), profile (up to 500 characters, may be empty), and task (up to 300 characters, may be empty).
- **participants**: up to 6 agents. Each has id, name, avatar, about, task (up to 300 characters, may be empty), and kind. The server rebuilds these from its own agent list, so the browser cannot add an agent the person is not allowed to use.
- **summary** and **summaryUpTo**: a running summary of older messages, and the message count it covers. The full messages are still stored.
- **createdAt** and **updatedAt**: times in ISO form.

Example (made-up values, labelled "Example"):

```json
{
  "id": "0d3c8f6e-2b1a-4e7d-9c55-7a1f4e2b9d10",
  "title": "Launch plan review",
  "topic": "Should we launch in March, or wait for the audit?",
  "mode": "router",
  "turnLimit": 3,
  "user": { "name": "Sam", "avatar": "🙂", "profile": "", "task": "" },
  "participants": [
    { "id": "example-critic", "name": "Critic", "avatar": "🧐", "about": "", "task": "Challenge the budget", "kind": "persona" }
  ],
  "summary": "",
  "summaryUpTo": 0,
  "createdAt": "2027-01-01T10:00:00.000Z",
  "updatedAt": "2027-01-01T10:05:00.000Z"
}
```

The person's name and profile are personal data. The form's hint says the agents read the profile.

## 3. Room messages (`chat-room-<roomId>`)

- **Name**: the messages of one room.
- **Storage**: user data namespace `chat-room-<roomId>`, one file per room.
- **Shape**: a list of messages in order, with no cap in the code.
- **Written by**: a new message from the person, and each agent reply from a turn.
- **Removed by**: deleting the room. The file is set to an empty list; it is not deleted.

Each message has:

- **id**: text, a UUID.
- **speakerId**: "user" for the person, or the agent's id.
- **speakerName**: the name shown on the message.
- **text**: the message. The person's messages are up to 4000 characters. Agent replies are limited by the model's output size (about 320 tokens).
- **mentions**: the ids of agents named with "@" in the person's message, in order.
- **model**: for agent replies, the model that wrote it (may be missing on older messages).
- **createdAt**: time in ISO form.

## 4. Summary (inside the room record)

- **Name**: the running summary.
- **Written by**: a turn, after enough older messages have built up. The write is skipped when another turn has moved the summary point since it was read (`saveRoomSummary`).
- **Used by**: the speaker's prompt for later turns, and the router is given only the recent messages.
- **Failure**: a summary failure is logged and not shown. The room keeps working without a new summary.

## 5. Catch-up brief (not stored)

- The brief is returned to the screen and shown until "Close". It is not saved.

## 6. Download (not stored)

- "Download" builds a Markdown file in the browser from the messages on screen. The file is not kept on the server. The file name is the room name in lower case with other characters changed to hyphens, plus ".md".

## 7. Unsaved draft and round state (browser memory)

- The draft text, the round progress, the floor state ("your turn"), and the raised hand. These are lost on leaving the page. The draft is kept when a send fails.

## Lifecycle

- **Created**: "Start room" writes the room record. No messages yet.
- **Changed**: "Save room" (edit) changes the settings and participants. The messages are kept.
- **Grows**: each message and each agent reply appends to the room's message file.
- **Deleted**: the room is removed from the list (two presses in the list), and its message file is emptied. Not undoable in the app.
- **Limits**: up to 6 agents per room; the message list has no cap in the code.

## Links to other data

- **Agent builder**: the saved and personal agents that can be added. Read here, not changed.
- **AI settings**: the person's model profiles. Their keys stay on the server. The screens get only model names.
- **Chat** (the one-to-one chat): not read or written here.

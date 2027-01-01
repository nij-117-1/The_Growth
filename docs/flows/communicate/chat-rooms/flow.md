# Chat rooms: flow

## The steps in order

1. The person opens `/communicate/chat-rooms` (page 1). The list shows their rooms, or the empty state.
2. The person presses "New room" (or "Start your first room") and fills in the form (page 2):
   - a room name (required) and an optional topic,
   - who joins: up to six agents, with an optional job for each,
   - how the next speaker is picked: "Router (a model decides)" or "Random",
   - replies per round (1 to 8, default 3),
   - their own name (required), avatar, profile (optional), and what they want from the room (optional).
3. The person presses "Start room". The room opens (page 3) with no messages.
4. The person writes a message and presses Send. The message is saved. If no round is already running, a round starts.
5. A round asks the agents for replies one at a time, up to the replies-per-round number:
   - a message with "@" and a name makes that agent answer first,
   - otherwise Router mode asks a small model who speaks next, or Random mode picks someone who did not speak last,
   - the chosen agent replies, and its reply is added to the conversation,
   - when the router chooses the person, the round stops and "It is your turn. Type your message." is shown.
6. The person can:
   - press "Next round" to run a round without a new message,
   - press "Raise hand" to ask to speak next (the round finishes the reply being written first),
   - press "Stop" to stop the round after the reply being written,
   - press "Ask {name}" to add "@name" to the box,
   - press "Catch me up" to get a brief (page 3, catch-up section),
   - press "Download" to save the conversation as a Markdown file,
   - press "Edit" to open the edit page (page 4).
7. The person can return with "All rooms", or delete a room from the list with a second press (page 1).

## Page 1: room list

**Identity**

- Route: `/communicate/chat-rooms`.
- Source: `webui/src/app/(authenticated)/communicate/chat-rooms/page.tsx` (server), rendering `webui/src/features/chat-rooms/components/rooms-list.tsx` (client).
- Dynamic page (`force-dynamic`). Route group `(authenticated)`.

**Purpose**

- Show the person's rooms, open one, start a new one, or delete one.

**Layout regions**

1. Page header with the title, description, and "New room".
2. Error line (when a delete fails).
3. The list of rooms, newest first, or the empty state.

**On-screen text**

- Browser title: "Chat rooms".
- Header title: "Chat rooms". Description: "Group talks with several agents and you. Each room keeps its own history.".
- Header button: "New room".
- Empty state: title "No rooms yet". Text: Start one with a topic, for example "Should we launch in March?", and pick two or three agents to discuss it. The starter team is one tap away. Button: "Start your first room".
- Room card: the title (one line), the topic (one line, if set), and a small line with the people ("{avatar} {name}" joined by " · "), then "Router" or "Random", then the last-updated time.
- Delete control: a small icon button with the accessible name "Delete {room title}". After the first press, the name becomes "Confirm delete of {room title}".
- Error line (when a delete fails): the message from the action.

**States**

- Empty: "No rooms yet" with the example and the button.
- Loaded: the list of cards, newest first.
- Deleting: the control for that room shows busy.
- Error: the message in a `role="alert"` line.
- Success after delete: the page refreshes.

**Actions**

- "New room": opens page 2.
- Card: opens the room (page 3).
- Delete: two presses. The first arms it; the second deletes the room and its messages. Not undoable.

**Data on this page**

- The list of rooms. See `data.md`.

## Page 2: new room (and the form it shares with the edit page)

**Identity**

- Route: `/communicate/chat-rooms/new`.
- Source: `webui/src/app/(authenticated)/communicate/chat-rooms/new/page.tsx` (server), rendering `webui/src/features/chat-rooms/components/room-form.tsx` (client).
- Dynamic page. Browser title: "New room".

**Purpose**

- Choose the topic, the person's own details, the agents who join, and the turn settings.

**Layout regions**

1. Page header: "New chat room" with its description.
2. "About the room": name and topic.
3. "Who joins": search, the kind filter, the list of agents, and the job fields for picked agents.
4. "How turns are taken": the mode choice and the replies-per-round number.
5. "You in this room": the person's name, avatar, profile, and want.
6. A summary panel ("Your room") at the bottom on phones (fixed), and on the side on desktop (sticky).

**On-screen text**

- Page header: "New chat room". Description: "Pick the topic, yourself, and the agents who join.".
- "About the room" (heading). Name label "Room name", placeholder "Launch plan review". Topic label "Topic (optional)", placeholder "Should we launch in March, or wait for the audit?".
- "Who joins" (heading). Search box accessible name "Search agents", placeholder "Search by name or what they do". Kind filter: "All", "Personas", "Starters", "Agents". Empty list: "No agents in this group yet." or `No agent matches "<search>".`.
- Kind labels on agents: "Starter", "Persona", "Agent". The agent list is labelled "Agents you can add".
- Picked agents: heading "Their job in this room (optional)" for each; job box accessible name "Job for {name}", placeholder "For example: challenge the budget"; remove button accessible name "Remove {name}".
- "How turns are taken" (heading). Mode choices: "Router (a model decides)" with "A small model reads the talk and picks who speaks next, or hands you the floor when you are needed."; "Random" with "Each agent speaks in a random order, never twice in a row. No model is used to pick.".
- "Replies per round" (label), with "How many agents reply each time a round runs. You can always run another round, or raise your hand.".
- "You in this room" (heading). "Your name here", "Avatar", "Your profile (optional)" (placeholder "A founder with a small team, who ships fast and dislikes jargon.", hint "The agents read this to understand who they are talking to."), "What you want from this room (optional)" (placeholder "Find the weak points before I commit.").
- Summary panel: "Your room". When empty: "No agents yet. Pick at least one.". Otherwise a line such as "2 of 6 agents · Router picks the speaker · 3 replies per round" (or "Random order"; "reply" or "replies").
- Buttons: "Cancel" (a link back), and the submit button: "Start room" (new), "Save room" (edit), "Saving..." (while saving).
- Saving status (screen readers): "Saving the room.".
- Validation messages (from `roomDraftProblem`): "Give the room a name.", "Keep the room name under 80 characters.", "Keep the topic under 500 characters.", "Choose how the next speaker is picked.", "Turns per round must be a whole number from 1 to 8.", "Give yourself a name for this room.", "Keep your name under 60 characters.", "Keep your profile under 500 characters.", "Keep your task under 300 characters.", "Pick at least one agent for the room.", "A room can have up to 6 agents.", "Each agent can be picked once.", "Keep each agent's task under 300 characters.".

**States**

- Empty (no agents picked): the summary says "No agents yet. Pick at least one.". The submit is allowed only after a valid draft.
- Validation error: the first problem is shown in the error line.
- Saving: the submit shows "Saving...".
- Save failed: the server's message is shown.
- Success: the room opens (page 3).

**Actions**

- Search and filter: narrow the agent list. No request.
- Pick or unpick an agent: changes the picked list. Picking is limited to six.
- Job for an agent: free text, up to 300 characters.
- Mode and replies per round: change the turn settings.
- "Start room": creates the room. Not confirmed (nothing is replaced).
- "Cancel": leaves without saving.

**Data on this page**

- See `data.md` (the room record, the participants, and the person's details).

## Page 3: one room (the conversation)

**Identity**

- Route: `/communicate/chat-rooms/<roomId>`. The id must be a UUID, or the page shows "not found".
- Source: `webui/src/app/(authenticated)/communicate/chat-rooms/[roomId]/page.tsx` (server), rendering `webui/src/features/chat-rooms/components/room-view.tsx` (client).
- Dynamic page. Browser title: the room's name.

**Purpose**

- Talk with the agents in turn, run rounds, and keep the conversation.

**Layout regions**

1. Header: a link "All rooms", the room's name, its topic, the settings line, the notice "Agent replies and catch-ups are AI-generated. Each turn sends the room's messages to the agent's model provider.", and the buttons "Catch me up", "Download", "Edit".
2. On phones and tablets: a "People" disclosure, closed.
3. The catch-up brief (when asked).
4. The conversation log (scrolls), then the round status, the floor note, the "Ask" row, the composer, the note, and the buttons.
5. On wide screens (`xl`), a side panel: "People" with each person and model, and the note about the helper model.

**On-screen text**

- Back link: "All rooms".
- Settings line: "Router picks the speaker" or "Random order", then "· {n} reply" or "· {n} replies per round".
- Buttons: "Catch me up" (sparkles icon), "Download", "Edit".
- Disclosure: "People ({n})" where n includes the person.
- Catch-up: heading "Catch-up (written by AI)", close button "Close", loading text "Reading the room...".
- Conversation log (screen readers: "Room conversation"). Empty: "Say hello, or ask someone by name." and, when the room has no topic, "Add a topic when you edit the room to focus the talk.". The empty state also offers starter prompts as buttons.
- Agent messages carry "· AI-generated" after the name.
- Round status: "Reply {n} of {limit}: an agent is writing..." while a round runs with a step, otherwise "An agent is writing the next reply...".
- Floor note: "It is your turn. Type your message.".
- Notice after a stop: "Stopped. A reply that was already being written will appear when you refresh the page.".
- Raised-hand notice (while a reply is being written): "Your hand is up. The agent that is speaking will finish, then it is your turn.".
- Error line: the message from the route, or "Could not reach the room. Check your connection and try again.", or "The room could not reply. Try again.".
- "Ask" row: "Ask {name}" buttons (one per agent; the aria label is "Ask a specific agent").
- Composer placeholder: "Type a message. Use @ and a name to ask someone.".
- Help note: "What do Send, Next round and Raise hand do?" (details) with three lines: "Send adds your message, then agents reply in turn.", "Next round asks for the room's replies without a new message.", "Raise hand asks to speak next. An agent that is already writing finishes first.".
- Buttons: "Send" (spinner while sending), "Raise hand" (or "Your turn" when the floor is the person's), "Stop" (while a round runs), "Next round" (disabled with no messages).
- Key hint: "Ctrl or ⌘ + Enter to send" (from `md`).
- Side panel: "People". Each person: "{name} (you)" with "Wants: {task}"; each agent: its name, "Job: {task}" (or its description), and "Model: {model}" (or "not set"). Footer: "Up to 6 agents. Each one answers with its own model." and "Router, summaries and catch-up use: {model}" (or "no light model set").
- Download file name: the room's name in lower case with other characters replaced by hyphens, plus ".md".

**States**

- No messages: the empty log with its prompts. "Next round" and "Download" are disabled. "Catch me up" is disabled.
- Running a round: the round status shows the step number and the limit. "Stop" is shown. Send is disabled.
- Waiting for the person: "It is your turn. Type your message." and the composer is enabled.
- Stopped: the stop notice.
- Error: the error line. The draft is kept.
- Not found: the page shows "not found".

**Actions**

- "Send": saves the message (Ctrl or ⌘ + Enter also sends), then starts a round if none is running.
- "Next round": runs a round without a new message. Disabled without messages.
- "Raise hand": asks to speak next. Shows "Your turn" while the floor is the person's.
- "Stop": stops the round after the reply being written. Not confirmed.
- "Ask {name}": puts "@name" into the box.
- "Catch me up": asks for a brief. Shows it above the conversation until "Close".
- "Download": downloads the conversation as Markdown.
- "Edit": opens page 4.
- "All rooms": returns to page 1.

**Data on this page**

- The room, its messages, and the model names. See `data.md`.

## Page 4: edit room

**Identity**

- Route: `/communicate/chat-rooms/<roomId>/edit`. The id must be a UUID, or the page shows "not found".
- Source: `webui/src/app/(authenticated)/communicate/chat-rooms/[roomId]/edit/page.tsx` (server), rendering `room-form.tsx` with the room.
- Dynamic page. Browser title: "Edit {room name}".

**Purpose**

- Change the room's topic, the people, their jobs, and the turn settings. The messages are kept.

**Layout regions**

- The same as page 2, with "Edit room" as the page header.

**On-screen text**

- Page header: "Edit room". Description: "Change a room's topic, people, jobs, and turn settings.".
- The form's text is the same as page 2. The submit button reads "Save room" and the cancel link goes back to the room.
- An agent that is no longer eligible stays in the list, so it can be removed.

**States**

- As page 2. After saving, the room opens.

**Actions**

- "Save room": saves the changes. The messages are not changed.
- "Cancel": returns to the room without saving.
- Removing an agent: "Remove {name}" takes the agent out of the room.

**Data on this page**

- See `data.md`.

## Open questions (flow)

- The starter prompts in the empty room are buttons whose wording is set in `room-view.tsx`; they were not quoted here.
- The side panel and the phone layout were not run.
- Whether "Stop" also stops a reply that has already started on the server was not run (the code stops the wait, and the reply appears after a refresh).

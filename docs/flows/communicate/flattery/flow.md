# Flattery Trainer: flow

## The steps in order

1. The person opens `/communicate/flattery-trainer`. The page shows "Loading your saved conversation…" until the saved session has loaded.
2. If there is no saved moment, the **Setup** view opens (page 1, view A).
3. The person chooses who they are talking to and how they take praise, optionally describes a real moment, and presses "Start the conversation". The server invents a moment. The **Conversation** view opens with the scene card "What you noticed" and the other person's opening line.
   - Branch: on failure, the setup stays with the message and the choices kept.
4. The person writes a line and presses the Send button. The other person replies with a private thought, a feeling, and a spoken reply. The line and the reply are added to the chat.
   - Each of the person's lines counts as one turn. Up to six turns are allowed.
   - Branch: on failure, the draft is kept and the error is shown.
5. The person may keep chatting until six lines are used, or press "Finish and get coaching" at any time after the first line.
   - When six lines are used, the line box is hidden and "Finish and get coaching" becomes the primary button.
6. The **Coaching report** view opens. It shows the score, what worked, what fell flat, the stronger line, the focus for the retry, and (in a disclosure) the other person's private thoughts.
   - Branch: on failure, the conversation is kept and the error box offers a retry.
7. The person chooses one action:
   - "Try again with this line": a new conversation on the same moment, with the stronger line in the box to edit or send (back to step 4).
   - "Start the moment fresh": a new conversation on the same moment, with an empty box (back to step 4).
   - "New moment" (two-step): discards the moment and returns to step 2.

## Page 1: the trainer page

**Identity**

- Route: `/communicate/flattery-trainer`.
- Source: `webui/src/features/practice/flattery-trainer/components/FlatteryTrainerPage.tsx`, with `SetupCard.tsx` and `ReportCard.tsx`.
- Client component. Route group `(authenticated)`. Server page file `webui/src/app/(authenticated)/communicate/flattery-trainer/page.tsx`.

**Purpose**

- Practise giving believable praise in a short chat, then get coaching and a retry.

**Layout regions**

1. Header: the title and one line.
2. On desktop (from `lg`), two columns: the chat on the left; the "What you noticed" card (or the report) on the right, in a 24rem column.
3. On phones, one column. Before coaching, "What you noticed" comes first; after coaching, the report comes after the chat.

**On-screen text**

- Title: "Flattery Trainer".
- Introduction: "Give praise that is believed: name something real, keep it in proportion, and ask for nothing."
- Loading: "Loading your saved conversation…".
- Setup introduction: "Pick who and how hard, chat for up to 6 lines, then get coaching and try the moment again."
- Setup choice groups: "Who are you talking to?" (options "Manager", "Teammate", "Friend", "Partner or family", "Someone you just met") and "How do they take praise?" (options "Easy: takes praise well", "Medium: a bit modest", "Hard: suspects flattery").
- Setup real-moment label: "A real moment (optional)". Placeholder: "My teammate stayed late to fix the demo and it went well. Leave out names.".
- Setup note: "What you type here and in the chat is sent to your AI model.".
- Setup start button: "Start the conversation". While waiting: "Setting the scene…".
- Setup error: the server message followed by "Your choices are kept.".
- Conversation card: the moment's title. Side card: "What you noticed", then the person's name and role, then the details as a list.
- Chat box: accessible name "Your line". Placeholder "Say it the way you would out loud". Send button: accessible name "Send".
- Waiting messages: "Your coach is reading the conversation…" (coaching) or "{name} is replying…" (reply).
- Coaching error: the message followed by "Your conversation is kept.", with a retry.
- Buttons: "Finish and get coaching", "New moment" (armed: "Tap again to discard this one").
- Hints: "Send a line first, then finish for coaching." (no lines yet), or "{n} lines left".
- Report title: "{name} felt: {feeling}", with the feeling words "Warmed", "Politely unmoved", or "Suspicious".
- Report score: the overall out of 10, with "/ 10". When there is a previous try: "{change} from your last try ({previous score})", with the change as "+2", "-1", or "same".
- Report score parts (labels): "Specific", "Believable", "Fits the moment", "About them". Each may show its change from the previous try in brackets.
- Report sections: "What worked", "What fell flat", "A stronger line" (with "Instead of: “…”" when the weakest line is known), "On your retry: " followed by the focus.
- Disclosure: "What {name} was thinking".
- AI notice: "AI-generated. Scores and reactions are guesses: real people differ.".
- Report buttons: "Try again with this line" (primary), "Start the moment fresh" (outline).

**States**

- Loading: "Loading your saved conversation…" (live status).
- Setup (empty): the two choice groups with defaults ("Teammate" and "Medium: a bit modest"), the optional moment box, and the start button.
- Setup (starting): the button shows "Setting the scene…", and a screen-reader status says the same.
- Conversation (open): the chat, the line box, "Finish and get coaching" (outline while the line box is open), and "{n} lines left".
- Conversation (waiting for a reply): the wait message "{name} is replying…" and the box is disabled.
- Conversation (full): six lines used. The line box is hidden. "Finish and get coaching" is the primary button.
- Coaching (waiting): "Your coach is reading the conversation…".
- Coaching (error): the error with "Your conversation is kept.", and a retry.
- Report (success): the report card. Next actions: "Try again with this line", "Start the moment fresh", "New moment".

**Actions**

- "Start the conversation": sends the person, the difficulty, and the real moment. Creates a new session with no lines.
- Send (the icon button, accessible name "Send"): sends the line. Does nothing when the box is empty or busy.
- "Finish and get coaching": sends the conversation for coaching. Needs at least one line. Disabled while busy.
- "Try again with this line": starts a new conversation on the same moment with the stronger line in the box. The box is focused.
- "Start the moment fresh": starts a new conversation on the same moment with an empty box.
- "New moment": a two-step button. The first press changes it to "Tap again to discard this one"; the second press discards the moment and conversation and returns to Setup. Not undoable.

**Data on this page**

- The moment, the conversation, the draft, the report, and the previous report are saved in the server session (`practice.flattery-trainer.session.v1`). See `data.md`.

## Open questions (flow)

- The exact layout switch on phones after coaching (the report moving after the chat) was read from the class names only.
- Whether the "Loading your saved conversation…" state shows for long on a slow connection was not timed.

# Everyday Conversations: flow

## The steps in order

1. The person opens `/communicate/everyday-talk`. The page shows "Set the scene" on the left and an empty conversation area on the right.
   - Branch: with `?plan=<id>` in the address and a matching saved plan, the "What is it about?" box is filled from the plan and the person is set to "Someone else".
2. The person chooses who they are talking to, writes what it is about, and writes their opening words. Optionally the person ticks "Practise holding a “no”: they keep pushing".
   - "Use the example" fills the "What is it about?" box with the example for the chosen person.
3. The person presses "Start conversation". The first message (the opening words) is sent. The AI's reply appears. The scene card changes to "The scene" and shows "With your partner" (or "With someone") and the situation text.
   - Branch: on failure, the error shows and the text is kept.
4. The person writes replies and presses "Send". Each reply is one turn. Up to eight of the person's turns are allowed, shown in the progress bar as "Turn n of 8".
   - Branch: if the text suggests danger, the safety note appears above the conversation and the help list is shown.
5. The person presses "Finish and get feedback" (or the button becomes the filled primary action after the eighth turn, where the text "That is all 8 turns. Finish to get your feedback." is shown).
6. The feedback section opens under the conversation: "What worked", "Try instead", and "You could say".
7. The person chooses one action:
   - "Save this feedback": saves the feedback to the account (button becomes "Feedback saved").
   - "Try it for real: ask me in two days": saves a plan with the suggested line (button becomes "I will ask in two days").
   - "Run it again with this line": clears the chat and starts again on the same scene, with the suggested line in the box to send as the opening words.
   - "Start a new conversation": clears the chat and the feedback; keeps the scene and the person.
8. The person may delete a saved feedback item from "Saved feedback" with two presses.
9. "Clear and start over" (during a conversation) asks "Clear this conversation?" and, if confirmed, clears the chat. The scene and the person stay.

## Page 1: the conversation page

**Identity**

- Route: `/communicate/everyday-talk`.
- Source: `webui/src/app/(authenticated)/communicate/everyday-talk/page.tsx` (server component), which renders `webui/src/features/gym/feel/components/Talk.tsx` (client component).
- Route group `(authenticated)`. The page title in the browser is set from the metadata "Everyday Conversations | Mind Gym".

**Purpose**

- Practise the words for a real conversation: a scene, a chat with the AI in a role, then short feedback and a way to keep it.

**Layout regions**

1. Top row: the back link "← Feel" on the left, and "I need help now" (a closed disclosure) on the right.
2. Page heading "Everyday Conversations" with its one-line description.
3. Two columns from `lg`: the scene card on the left (sticky on desktop), the conversation on the right.
4. Scene card: the choice of person, the "What is it about?" box, "Use the example", and the "Practise holding a “no”" checkbox, before the start. After the start, the scene text, the progress bar, and the clear control.
5. Conversation area: the empty example or the messages, the loading line, the reply box with its button, the finish button, and the status line.
6. Feedback section (when there is feedback) and the saved feedback list, under the conversation.
7. Footer note (`PracticeLine`).

**On-screen text**

- Back link: "← Feel".
- Header control: "I need help now" (closed). Opened, it shows the helplines.
- Heading: "Everyday Conversations".
- Description: "Try the words here before you say them. The AI plays the other person. Leave out real names."
- Scene heading: "Set the scene" (before start) or "The scene" (after start).
- Person choice legend: "Who are you talking to?". Choices: "Partner", "Parent", "Friend", "Colleague", "Brother or sister", "Child", "Grandparent", "Manager", "Neighbour", "Teacher", "Housemate", "Someone else".
- Situation label: "What is it about?". The box has a placeholder from the chosen person's example (for example "We keep arguing about who does the housework." for Partner).
- "Use the example" (ghost button).
- Checkbox: "Practise holding a “no”: they keep pushing".
- Hint before start (`startHint`): "To start, add what it is about and your opening words." or "To start, add what it is about." or "To start, add your opening words.". Once started: "Write your reply to keep going." when the reply box is empty.
- Started scene: "With your partner" (or "With someone" for "Someone else") and the situation text.
- Progress: "Turn {n} of 8" (visible, hidden from screen readers) and a bar labelled "Turns used: {n} of 8".
- "Clear and start over" (ghost). Confirm group "Clear this conversation" with the text "Clear this conversation? Its messages are lost, and any feedback you have not saved.", buttons "Yes, clear it" and "Keep it".
- Empty conversation: title "Your conversation appears here". Example (labelled "Example, not from the AI:"): "Partner: Can we talk about the housework? I feel like I do most of it." and "You: I want us to share it. Could we each take two jobs this week?".
- Message labels: "You", or the person's label with "(AI)", for example "Partner (AI)".
- Loading lines: "Waiting for a reply…", "Reading the conversation…", "Saving…".
- Reply box label: "Your opening words" (before start) or "Your reply" (after start). Placeholder "Say it as you would out loud.".
- Start button: "Start conversation". Send button (after start): "Send".
- Finish button: "Finish and get feedback". Full note: "That is all 8 turns. Finish to get your feedback.".
- Status lines (screen readers): "Feedback ready.", "Reply ready.".
- Error box: the message from the action, or "Something went wrong. Your text is kept. Try again.".
- Safety note title: "You matter, and you don't have to handle this alone." Body: "If you or someone else may be in danger, call your local emergency number now, or contact a person you trust. These lines are there to talk:" Then the helplines list, and the link "Another country: find a helpline (opens a new tab)".
- Footer note: "This is practice, not therapy. If anyone is in danger, contact local emergency services or a trusted person. Your situation and messages are sent to your AI model. This app does not save the chat: leaving the page clears it."
- Feedback heading: "AI feedback" with "can be wrong". Sub-headings: "What worked", "Try instead", "You could say".
- Feedback buttons: "Run it again with this line", "Save this feedback" (after saving: "Feedback saved"), "Try it for real: ask me in two days" (after planning: "I will ask in two days"), "Start a new conversation".
- Saved note: "Saving keeps the feedback on your account, not the chat. You can delete it below.".
- Saved list heading: "Saved feedback". Delete: "Delete", then "Tap again to delete" (two-step).
- Habit labels (in the saved list's habit counts): "Asked a question", "No “you always” or “you never”", "Said what you feel or need".

**States**

- Before start: the scene card shows the choices. The conversation area shows the example. The start button is disabled until both the situation and the opening words have text (`canStart`, `webui/src/features/gym/feel/lib/talk-flow.ts`). After the start, the reply button is disabled while the reply box is empty.
- Waiting for a reply: the loading line shows "Waiting for a reply…". The reply box and its button are disabled.
- Conversation: messages listed with their labels. Reply box and Send enabled.
- Full (eight turns): the reply box is hidden, the note "That is all 8 turns. Finish to get your feedback." shows, and "Finish and get feedback" is the filled button. The reply box is also hidden while feedback is shown.
- Reading feedback: the loading line shows "Reading the conversation…".
- Feedback shown: the feedback section with the four actions.
- Safety: the safety note is shown above the conversation.
- Error: the error box with the message. The text the person typed is kept.
- Saved: "Feedback saved" and "I will ask in two days" are shown disabled.

**Actions**

- "Start conversation" / "Send": sends the person's text. No confirm.
- "Finish and get feedback": asks the coach for feedback on the conversation so far. Not confirmed.
- "Use the example": fills the situation box with the person's example. Does not send anything.
- "Clear and start over": a two-step clear. "Yes, clear it" clears the chat, the feedback and the errors, and keeps the scene and the person. "Keep it" closes the confirm.
- "Save this feedback": saves the feedback to the account (not the chat).
- "Try it for real: ask me in two days": saves a plan with the suggested line, due in two days.
- "Run it again with this line": clears the chat and puts the suggested line in the reply box to send as the new opening words.
- "Start a new conversation": clears the chat and the feedback. Keeps the scene and the person.
- "Delete" (saved list): two presses. The first changes the button to "Tap again to delete". The second removes that saved feedback.
- "I need help now": opens the helpline list.

**Data on this page**

- The chat, the draft, the feedback, and the scene are kept in memory only. The saved feedback list and the plan are stored on the account. See `data.md`.

## Open questions (flow)

- Whether the saved feedback list shows a message when it is empty was not read in this pass.
- The keyboard behaviour of the reply box (for example a shortcut to send) was not checked.
- For every person other than "Someone else", the scene line reads "With your " followed by the person's label in lower case (for example "With your brother or sister"). This was read from the code only.

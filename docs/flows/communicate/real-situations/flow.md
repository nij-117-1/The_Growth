# Real situations: flow

## The steps in order

1. The person opens `/communicate/real-situations`. While the page loads, it shows "Loading your path and saved feedback…".
2. The **library** (page 1, view A) opens. The field is the person's path field when they have a path, otherwise "Any other field". The person may change the field.
3. The person chooses one of:
   - a moment from the field's list (twelve moments in all, spread across the three fields),
   - a team moment under "Teams and leading" (seven in all),
   - "Describe your own situation".
4. The **practice** (page 1, view B) opens.
   - For a moment from the library, the AI speaks first with the moment's opening line. The person writes a reply.
   - For an own situation, the person first fills in "Who are you talking to?" and "What is happening, and what do you want?", then starts. The person speaks first.
   - Branch: "Start practice" is disabled until both own-situation fields have text. A library moment can start at once (its details box is optional).
5. The person writes replies and presses Send. Each reply is one turn. Up to eight turns are allowed.
   - Branch: if the text suggests danger, the safety note appears.
   - Branch: on failure, the draft is kept and "Try again" is offered through the error box (the retry sends the same line or asks for feedback again).
6. The person presses "Finish and get feedback" (or "Get feedback" when the eighth turn is used). The AI writes short feedback: "Your feedback", with what worked, the one change, and a better line.
7. The person chooses one of:
   - "Practise again": the same moment again, with an empty chat.
   - "Copy better line": copies the better line to the clipboard.
   - "Choose another situation": returns to the library (view A).
8. The saved feedback appears in the "Your saved feedback" list (and at the top as "Where you left off" for the newest item). The person can press "Practise this again" on the newest item to return to its moment, or "Copy better line" on any item, or "Delete" with a second press.

Branch for leaving: "All situations" during a chat with messages but no feedback asks first with "Tap again to leave and lose this chat".

## Page 1: the real situations page

**Identity**

- Route: `/communicate/real-situations`.
- Source: `webui/src/app/(authenticated)/communicate/real-situations/page.tsx` (server), rendering `webui/src/features/path/situations/components/Situations.tsx` (client), and `components/Practice.tsx` (client) when a moment is chosen.
- Route group `(authenticated)`. Loading: `loading.tsx` in the same folder.

**Purpose**

- Practise the moments that count, with short AI feedback, and keep the feedback.

**Layout regions**

1. Page header (shared header component): title "Real situations" and its description.
2. Left column (desktop, from `lg`, about 20rem on the right for the saved list):
   - the "Where you left off" card (if any saved feedback),
   - the path line (or the "No path yet" line),
   - the field choice,
   - "Pick a moment to practise" with the moment cards,
   - "Teams and leading" with the team cards,
   - the footer line.
3. Right column: the saved feedback list, or the error box.
4. Practice view: a back button at the top; the title and goal; the "Last time" note (when there is one); the safety box for the field; the setup form or the conversation; the safety note; the reply form; "Get feedback" and the feedback.

**On-screen text, library**

- Header title: "Real situations". Description: "Practise the moments that count before they happen. Pick one, talk it through, and get short AI feedback.".
- Path line: "Your path: {goal}" when there is a path. Otherwise "No path yet. Choose your kind of field below, or make your path." with the link "make your path".
- Field legend: "Kind of field". Field names: "Medicine and health care", "Sport and fitness", "Any other field".
- Section heading: "Pick a moment to practise". Each moment card shows its title and goal. Example: "Taking a patient history" with the goal "Ask clear, kind questions and find out what is wrong.".
- Own card: "Describe your own situation" with "Any field, any conversation you are preparing for.".
- Section heading: "Teams and leading". Team card titles begin with "Leading:", for example "Leading: settle two teammates".
- Footer: "All people here are invented. " followed by the field's safety text. For the medicine field, also "Never type real patient details.".
- Field safety texts: medicine: "For study and practice only. It is not medical advice and must never be used to decide about a real patient."; sport: "This does not replace a doctor. Stop if something hurts, and get pain or injuries checked."; any other field: "AI can be wrong. Check important facts with someone who works in the field.".
- Resume card: "Where you left off · {date} · AI feedback, can be wrong", the title of the moment, "One thing to change: " and the change, then "Practise this again". When the moment is no longer in the list: "This moment is no longer in the list. Pick another one below.".
- Saved list heading: "Your saved feedback". Empty state: title "No saved feedback yet", text "Finish a practice and its feedback is saved here. For example, after “Job interview”: “A better line: Could I have until Friday, and I will send a draft by then?”".
- Saved item: "Written by AI. It can be wrong.", "Copy better line", and delete: "Delete", then "Tap again to delete".
- Errors: saved list could not be read: "Your saved feedback could not be loaded. You can still practise. Reload the page to try again."; delete failed: "Could not delete. Try again.".

**On-screen text, practice**

- Leave button: "All situations" or, when armed, "Tap again to leave and lose this chat".
- Title: the moment's title, or "Your own situation".
- Goal line: the moment's goal, or "Say who is there and what is happening. You speak first.", followed by "The AI plays the other person.".
- "Last time, one thing to change: " and the note (shown before the first start).
- Safety box: the field's safety text and, for medicine, "Invented patients only. Never type real patient details, and never use this for a real patient."; for the other fields, "Do not type real names or private details about anyone.".
- Own situation fields: "Who are you talking to?" (placeholder "My head teacher"), and "What is happening, and what do you want?" (placeholder "I want to ask for more time to finish my project."). For a moment: the moment's detail label followed by "(optional)", with its example as the placeholder.
- Start button: "Start practice".
- After start: "Your details: {detail}" (when given). Conversation list label "Conversation". Speaker labels: "You", or the role and "(practice)" for the first line of a moment, or "(AI)".
- Reply box label: "Your opening words" (no message yet, own situation) or "Your reply". Placeholder "Say it as you would out loud.". Ctrl or ⌘ + Enter sends.
- Buttons: "Send", "Finish and get feedback" (after the first turn), "Turn {n} of 8" (text).
- Full: "That is all 8 turns." and "Get feedback".
- Loading: "Waiting for a reply…" or "Writing your feedback…".
- Feedback heading: "Your feedback" with "written by AI, can be wrong".
- Saved note after feedback: "Saved. The chat itself is not saved." or "This feedback was not saved. Copy anything you want to keep.".
- Buttons after feedback: "Practise again", "Copy better line" (copied: "Copied", and "Copied to clipboard." for screen readers), "Choose another situation".
- Errors: "The AI could not answer. Your text is kept." or the limit message. The draft is kept.

**States**

- Loading: "Loading your path and saved feedback…".
- Library (empty saved list): the empty state shown above, and the moment cards.
- Library (saved failed): the error box in place of the list.
- Practice, not started: the setup form (own situation) or the moment's details box, and "Start practice" (disabled for an own situation until both fields have text).
- Practice, chatting: the conversation, the reply form, "Finish and get feedback" after the first turn.
- Practice, full: "That is all 8 turns." and "Get feedback".
- Practice, waiting: the loading text, and the reply form is disabled.
- Practice, feedback: the feedback card (focused when it arrives), the saved note, and the three actions.
- Practice, safety: the safety note appears above the reply form.

**Actions**

- Field chips: change the list of moments. No request is sent.
- A moment card, "Describe your own situation": opens the practice view.
- "Start practice": starts the chat. For an own situation, it needs both fields.
- Send (or Ctrl or ⌘ + Enter): sends the line.
- "Finish and get feedback" / "Get feedback": asks for the feedback. Saves the feedback when there is no safety concern.
- "Practise again": clears the chat and feedback, keeps the moment.
- "Copy better line": copies the better line.
- "Choose another situation": returns to the library.
- "All situations": returns to the library. Asks first when a chat has messages but no feedback.
- "Practise this again" (resume card): opens the moment of the newest saved item, with its change shown as the last note.
- "Delete" (saved item): two presses.

**Data on this page**

- The chat and the draft are kept in memory. The saved feedback list is kept on the account. See `data.md`.

## Open questions (flow)

- Whether the "Try again" retry wording shows on every error was not traced; the code has a retry for the reply and the feedback steps.
- The phone layout was not run.
- The focus moves to the feedback heading when it arrives (from the code); this was not tested with a screen reader.

# Idea Gym: flow

## Steps

1. **Open the page.** The person opens `/create/idea-gym`. The page loads the last five saved rounds. The question box shows the first starter question, unless the person already has a draft.
2. **Setup.** The person keeps the question or changes it (by hand, with "Another question", or with "New question with AI"), picks a timer, and taps "Start".
3. **List.** The question is shown at the top. The person types ideas and presses Add. A countdown runs if a timer was chosen. The person taps "Pick my best" when ready.
4. **Pick.** The person chooses one idea, optionally improves it, optionally fills in the count, then saves (with or without AI feedback) or puts the idea on the Try list.
5. **New round.** The person taps "Start a new round" and confirms with a second tap, unless the round is already saved (then it clears at once).

**Branches**

- No saved rounds → the history panel offers "Use an example question".
- History read fails → the panel shows its error; the round still works.
- Timer "No timer" → no countdown; the list is open-ended.
- Timer runs out → the list stays usable and the message "Time is up. Add more if you like, or pick your best." appears.
- List reaches 100 ideas → the message "Your list is full. Pick your best." appears, and the Add button is disabled.
- AI question fails → the current question is kept, and the error can be retried.

## Page: Idea Gym

**Identity**

- Route: `/create/idea-gym`.
- Source: `webui/src/app/(authenticated)/create/idea-gym/page.tsx` (server page), and `webui/src/features/gym/create/components/IdeaGym.tsx` (client component, marked `"use client"`).
- Route group `(authenticated)` removed from the URL.
- Page title metadata: "Idea Gym | Mind Gym".

**Purpose**

Help the person produce many ideas against a question, then pick and improve one.

**Layout regions**

1. Header: title "Idea Gym" and the blurb, with a back link to Creative Exercises.
2. Main column: the current step (setup, list, or pick).
3. Side column ("If you run dry"): past rounds (setup step only) and the nudges. Hidden on the pick step.

**On-screen text**

Source: `webui/src/features/gym/create/components/IdeaGym.tsx`, plus the shared header `webui/src/features/gym/create/components/ScreenHeader.tsx`.

- Header: "Idea Gym"; blurb "List lots of ideas first. Judge them later."; back link "← Creative Exercises".
- Side column heading: "If you run dry". Nudges (listed as shown): "What would a child suggest?", "What if it had to be free?", "Do the opposite.", "Borrow a trick from nature.", "Make it tiny. Make it huge."
- Side column label for the aside: "If you run dry".

*Setup step:*

- Question box label: "Your question (change it to anything you like)". Placeholder is the first starter question, "How many ways could you use an empty glass jar?".
- Buttons: "Another question"; "New question with AI" (while writing: "Writing a question…"); "Put my last question back" (only after an AI change).
- Note under the buttons: "“New question with AI” sends your current question to your AI model."
- After an AI change: "Written by AI. Edit it if you like."
- While writing: "Writing a new question from yours…"
- Timer legend: "Timer". Options: "1 min", "3 min", "5 min", "No timer". Default: 3 min.
- Start button: "Start".

*List step:*

- The question, shown in a box.
- Count line: "N idea" or "N ideas".
- Timer (when running): labelled "Time left" for screen readers, shows m:ss.
- Status line: "Time is up. Add more if you like, or pick your best." or "Your list is full. Pick your best.".
- Add box: label "New idea"; placeholder "Type an idea, press Enter"; button "Add".
- Button "Pick my best" (disabled with no ideas).
- Undo line after a removal: "Removed “X”." with a button "Undo".
- Empty list: heading "Your ideas appear here"; text "Silly ones count too. Try an example: “{example}”." (the example is the fixed text "A bench that doubles as a bookshelf", from `EXAMPLE_IDEA` in `IdeaGym.tsx`); button "Use this example" (fills the box, adds nothing).
- Each idea has a remove button labelled "Remove <the idea>" for screen readers.

*Pick step:*

- The question, in grey text.
- Heading: "Which one do you like best?" (a radio list of the ideas).
- Textarea label: "Make it better (optional)". Placeholder: "Who is it for? What would make it easier or more fun? What is the first step?".
- Disclosure: "More details (optional)". Inside: "How many different kinds of ideas are on your list?" (a number box).
- Hint when nothing is chosen: "Choose one idea to continue."
- Save panel: "Get AI feedback", "Save only". Hint "“Get AI feedback” sends your task and ideas to your AI model." Saved note: "Saved to your work.". Link: "See saved work".
- Try button: "Add to Try it this week"; after adding "Added to Try it this week". Note: "Puts this idea on your Create page, so you can test a small version this week."
- Buttons: "Back to my list"; "Start a new round" (after one tap: "Tap again to clear this round").

*Side column, setup step (past rounds):*

- Heading "Your past rounds".
- Empty: "No saved rounds yet", text "Save a round to see it here.", button "Use an example question".
- Each round: the question, "N ideas", "· best: <idea>" when there is one, and the date; button "Use this question again".
- Link at the bottom: "See all saved work".
- Failure: "Could not load your past rounds. You can still start a new round."

**States**

- **Empty:** described above for the list step, and the past-rounds empty state for setup.
- **Loading:**
  - AI question: the text "Writing a new question from yours…" appears under the buttons, and the question box is locked.
  - Save: the save panel shows "Reading your idea…" (AI) or "Saving…" (save only), and the save buttons are disabled.
  - Try: the Try button is disabled while adding.
- **Error:**
  - AI question: the error message, with a retry. The current question is kept. Fallback message: "Could not write a question. Your current question is kept."
  - Save: a message, and the text is kept. Fallback message: "Something went wrong. Your text is kept. Try again."
  - Try: "Could not add it. Try again."
  - Past rounds read: see the side column above.
- **Success (save):** "Saved to your work." and the AI feedback panel (when AI was used). The panel's heading is "AI feedback" with the note "can be wrong", and has up to four parts: "What worked", "Improve", "Try next", "Example".
- **Success (add to try list):** the button reads "Added to Try it this week".

**Actions**

- "Another question": picks the next starter question in order. No AI call. No confirmation.
- "New question with AI": sends the current question and a random seed to the AI model. The result replaces the question box. Reversible with "Put my last question back".
- "Start": starts the list step and starts the timer if one was chosen.
- "Add" and Enter in the add box: adds the idea. Duplicates (ignoring case) are skipped. Blank ideas are ignored. Ideas are kept newest first.
- Remove (per idea): removes it, with "Undo" on the line below the list.
- "Pick my best": moves to the pick step. Needs at least one idea.
- "Back to my list": returns to the list step and clears the timer's end time, so the list is open-ended from then on.
- "Get AI feedback" and "Save only": save the round. "Save only" makes no AI call.
- "Add to Try it this week": adds the chosen idea to the Try list.
- "Start a new round": first tap asks for confirmation; second tap clears the screen. If the round is already saved, there is no confirmation.

**Data on this page**

See [data.md](data.md) for the saved round, the draft, and the progress record.

## Open questions

- Whether the history panel's "Use this question again" keeps the ideas from the saved round is not confirmed. The code sets only the question.
- The warning text for a full list and for time-up is read from the code; the exact look on a phone was not checked.

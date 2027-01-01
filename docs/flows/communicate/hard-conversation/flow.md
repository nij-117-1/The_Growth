# Hard conversation: flow

## Pages in order

1. Open the page (route `/communicate/hard-talk`). The page shows the safety line, a status line if plans are waiting, the plan form, and the list of plans.
   - Branch: if a plan is due (its follow-up day has come and it has no outcome yet), the plans waiting list is shown first on phones.
   - Branch: if there are no plans, the empty state offers to fill the form with an example.
2. Write and save a plan (the form). "Save plan" saves it and shows the Next step line.
   - Branch: "Rehearse it" opens Everyday Conversations with the plan.
   - Branch: "Not now" hides the Next step line.
3. Record the outcome of a plan (the list): "I had the talk" (with an optional note), or "Not yet" to ask again in two days.
4. Edit, print, rehearse, or delete a plan from its card.

## Page spec: Hard conversation (route `/communicate/hard-talk`)

### Identity

- Route: `/communicate/hard-talk`.
- Source: `webui/src/app/(authenticated)/communicate/hard-talk/page.tsx` (server component, `export default async function Page`), and `webui/src/features/people/components/HardTalk.tsx` (client component, marked `"use client"`).
- Route group: `(authenticated)`, not part of the URL.

### Purpose

Help the person plan a difficult conversation in five steps, rehearse it, then record how it went.

### Layout regions

1. Page header: the icon, the title "Hard conversation", and the header text.
2. Safety line and, when shown, the safety note.
3. Status line: the "Did you have the talk?" prompt when plans are waiting.
4. Feedback area: loading, error or success line (scrolls into view on error).
5. Saved-plan panel: appears after a save, with "Rehearse it" and "Not now".
6. Two columns on wide screens: the plan form (left), the list "Your plans" (right). On phones the list comes first when a plan is waiting.

### On-screen text

Header (`HardTalk.tsx`):

- Title: "Hard conversation"
- Description: "Calm down, understand them, find your words, rehearse, then have the talk."

Safety line (`HardTalk.tsx`): "If you are afraid of this person, or have been hurt or threatened, do not plan to confront them alone. Talk to someone you trust or a local support service first. In an emergency call your local emergency number."

Waiting prompt (`role="status"`): "Did you have the talk? N waiting for you below. “Not yet” is a fine answer." (N is the number of plans waiting)

Saved-plan panel:

- Text: "Next step: rehearse what you will say, or leave it. The app asks how it went on {date}."
- Buttons: "Rehearse it", "Not now"

Plan form:

- Heading: "New plan" (or "Edit plan" while editing)
- Five fields, numbered 1 to 5, with these labels and hints (the hint is the placeholder):
  1. "What is it about, and with whom?" (hint: "No real names. For example: my flatmate and the cleaning.")
  2. "Calm down first: what do you feel, and what would help you stay steady?" (hint: "Nervous. I will breathe out slowly and not start late at night.")
  3. "Their side: what might they feel and need?" (hint: "Tired after shifts. Wants to feel they are not being blamed.")
  4. "Your words: what happened, how it affects you, what you need" (hint: "When the dishes stay overnight I feel stuck. Can we agree a time?")
  5. "What would you accept, and what will you do if it goes badly?" (hint: "A rota for two weeks. If it gets heated, I will ask to stop and come back tomorrow.")
- Date field: "Ask me how it went on"
- Buttons: "Save plan" (while saving: "Saving…"), "Cancel edit" (only while editing), "Calm down: breathe"
- Note under the form: "Saved on your account. Only “Rehearse” sends data to the AI model: the About text is used as the situation, and whatever you type in the rehearsal. The rehearsal replies are AI-generated."

Plan list:

- Heading: "Your plans"
- Count line (when there are plans): "N open · N had the talk"
- Empty state: title "No plans yet"; text "For example: “A friend keeps cancelling and I want to say it matters to me.” Nothing is saved until you press Save."; button "Fill the form with an example"

Each plan card (collapsed summary):

- The first line is the "About" text.
- Second line: "Talked on {date}" (when done), "How did it go?" (when due now), or "Follow-up {date}".

Each plan card (expanded):

- Field labels for the four other answers (shown when filled in).
- "What happened? (optional, private)" (note box)
- Buttons: "I had the talk" (when not yet done) or "Save note" (when done), "Not yet", "Rehearse", "Print", "Edit", and the two-tap delete control.

Messages (status and error lines):

- "Plan saved." · "Saved. Well done for trying." · "I will ask again in two days." · "Plan deleted."
- Busy labels: "Saving your plan…", "Saving your note…", "Moving the follow-up…", "Deleting…"
- Error: "Check what you typed and try again." (validation) and "Could not save. Your text is kept. Try again." (other failures). Both are shown with the error component, and the text is kept.

States:

- Empty: the empty state text and its example button above.
- Loading: the busy label names the step (see above). The form stays visible.
- Error: the error message is shown and the page scrolls to it. The form keeps the text.
- Success: the status line and, after a save, the saved-plan panel with "Rehearse it".

Actions:

- "Save plan": saves a new plan, or updates the one being edited. Needs the About text.
- "Edit" on a plan: loads it into the form (not saved until "Save plan").
- "Cancel edit": clears the form and leaves edit mode.
- "I had the talk" / "Save note": records the day and the note.
- "Not yet": moves the follow-up two days later and clears the done day.
- "Rehearse": opens Everyday Conversations with the plan.
- "Print": opens the print dialog with the plan's fields opened.
- Delete (two taps): removes the plan after the second tap. The name of the plan is in the confirm.

Data on this page: see [data.md](data.md).

## Open questions

- The text of the two-tap delete control was not read (`TwoTapDelete.tsx`).
- The safety note text (`SafetyNote`) and the danger check (`suggestsDanger`) were not read.

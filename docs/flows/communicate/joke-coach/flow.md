# Joke Coach: flow

## The steps in order

1. The person opens `/communicate/joke-coach`. The page opens on the **Work on a joke** tab (page 2).
2. The person either types a joke into the box, or opens "No joke yet? Get one to start from" and presses "Write me a joke" (branch A below).
3. The person presses "Review my joke". The review appears under the form (page 2, result state).
4. The person chooses one of the result actions:
   - "Use this version": the stronger version goes into the box. The previous text can be restored with "Undo: bring back my text". Then go back to step 3 to review again.
   - "Save joke" or "Save my version": saves a joke to the Saved tab (branch B).
   - "Practice telling it": opens **Practice** (page 3) with the joke filled in.
   - "Regenerate" (toolbar): reruns the review for the same joke.
5. The person opens **Practice** (page 3), describes a goal, and starts a session. The coach sets a drill.
6. The person writes an attempt and submits it for feedback. The feedback shows a score out of 10, strengths, gaps, and the next focus.
7. The person presses "Next drill" to build the next exercise on the gaps, or starts a new session.
8. The person opens **Saved** (page 4) to see kept jokes. From there the person can "Work on it" (back to step 3), "Practice telling it" (to step 5), "Copy", or "Delete".

Branch A (write a joke first):

- "Write me a joke" takes the topic, style, and audience (preset or custom). The joke it writes goes into the box.
- The written joke is labelled AI-generated, and the person is asked to read and edit it before using it as their own.

Branch B (save a joke):

- Saving needs an active master subject. Without one, the message "Choose a master subject first from the Learn page to save jokes." is shown.
- On success the button shows "Saved".

Handoff rule: a joke sent to another tab is applied once. Picking a tab by hand clears it.

## Page 1: the tab shell

**Identity**

- Route: `/communicate/joke-coach`.
- Source: `webui/src/features/practice/joke-coach/components/pages/JokeCoachPage.tsx`. Client component.
- Route group `(authenticated)`. Server page file `webui/src/app/(authenticated)/communicate/joke-coach/page.tsx`.

**Purpose**

- Hold the three tabs, and pass a joke from one tab to another.

**Layout regions**

1. Heading and one-sentence introduction.
2. Tab list (three tabs, full width on phones, fitted width from `sm`).
3. The active tab's content.

**On-screen text**

- Heading: "Joke Coach".
- Introduction: "Make your joke land before you tell it: see what to fix, get a stronger version, and practice saying it."
- Tabs: "Work on a joke", "Practice", "Saved".
- Page title (browser tab): "Joke Coach".

**States**

- Not applicable on the shell: each tab has its own states.

**Actions**

- Tab click: switches tab and clears any pending handoff.

**Data on this page**

- The active tab and the handoff are held in memory only. They are not saved.

## Page 2: Work on a joke (tab `workshop`)

**Identity**

- Route: `/communicate/joke-coach`, tab `workshop` (the default tab).
- Source: `webui/src/features/practice/joke-coach/components/modes/WorkshopMode.tsx`, with `ReviewResult.tsx`, `ModeLayout.tsx`, `AiNotice.tsx`, and `SaveJokeButton.tsx`.
- Client component.

**Purpose**

- Make one joke better: a score, what to fix, what to keep, a stronger version, and a predicted room reaction.

**Layout regions**

1. Form card: the joke box, then "Try an example" (shown only when the box is empty) and "Undo: bring back my text" (shown after an example, a written joke, or "Use this version" replaced the text).
2. Disclosure "No joke yet? Get one to start from": topic and style choices and "Write me a joke".
3. Disclosure "Who and where (optional)": audience, venue, rewrite goal.
4. "Review my joke" button.
5. Result area: score, version chain, "Stronger version" card, review sections, result toolbar, and "Save my version".
6. Empty state (no review yet) when nothing has been reviewed.

**On-screen text**

- Joke box label: "Your joke". Placeholder: "Type or paste it the way you would say it.".
- Try an example text (the example joke is the source constant `EXAMPLE_JOKE`): "Try an example". Example value: "Why do programmers prefer dark mode? Because light attracts bugs."
- "Undo: bring back my text".
- Disclosure titles: "No joke yet? Get one to start from", "Who and where (optional)".
- Field labels inside the disclosures: "Topic", "Style", "Audience", "Venue", "Rewrite goal". Custom text placeholder for venue: "e.g. team lunch, wedding toast".
- Buttons: "Write me a joke" (while writing: "Writing a joke…"), "Review my joke".
- AI notice for the write action: "The joke it writes is AI-generated. Read it and edit it before you use it as yours.".
- AI notice for results: "AI-generated. Its scores and predictions are guesses: a real room decides." and "The text you enter is sent to an AI model to make this result.".
- Empty state: title "Your review appears here". Items: "Type or paste your joke.", "Review it: a score, what to fix, and a stronger version.", "Use the stronger version and review again, or practice telling it.".
- Live region (announce): "Writing a joke.", "Reading your joke.", or "Review ready.".
- Validation: "Type or paste your joke first" (empty box); "Keep it under 5000 characters".
- Result card:
  - "Your version" and the score out of 10.
  - "Score by version: …" when there is more than one version; otherwise "Last version: …" when there is a previous score.
  - Badge "Likely reaction: …" (the reaction word).
  - If the joke changed since the review: "You changed the joke. This review is for the earlier version.".
  - "Stronger version" (heading), with buttons "Use this version", "Save joke" (SaveJokeButton, idle label "Save joke"), and "Practice telling it".
  - Review sections (from `lib/review.ts`): "Fix first", "Keep", "How to tell the stronger version", "More detail" with "What changed in the rewrite", "Risks in the room", "Why it works (or does not)", "Scores for your version". A backup line starts "If it gets silence:".
  - Toolbar (`ResultActions`): "Download", "Regenerate", and the notice "Copied to clipboard". The save button for the person's own version: "Save my version".

**States**

- Empty: "Your review appears here" with three steps. No example review is shown.
- Loading (review): the button is disabled, the live region says "Reading your joke.", and "Stop waiting" is shown in the shared layout.
- Loading (write): the "Write me a joke" button shows "Writing a joke…" with a spinner. The live region says "Writing a joke.".
- Error: the message from the server is shown in the error area. The joke text is kept. The message text is the server's; the place it appears was not traced in this pass.
- Success: the result card is shown. Next actions: "Use this version", "Save joke", "Practice telling it", "Regenerate", "Download", "Save my version".
- Outdated result: if the joke text is changed after a review, the notice above the result says so.

**Actions**

- "Try an example": fills the box with the example joke. Shown only while the box is empty. Nothing is sent.
- "Undo: bring back my text": restores the text that the last replacement (an example, a written joke, or "Use this version") removed. Nothing is sent.
- "Write me a joke": sends the topic, style and audience to the model and puts the result in the box. Does not save anything.
- "Review my joke": sends the joke and the optional audience, venue and rewrite goal. Stores the result and the version.
- "Use this version": puts the stronger version into the box. Does not review.
- "Practice telling it": opens the Practice tab with the joke filled in.
- "Regenerate" (toolbar): reruns the review on the current joke.
- "Save joke" and "Save my version": save the joke to the Saved tab. Needs an active master subject.
- "Stop waiting": stops waiting (the server call still runs).

**Data on this page**

- The joke box text, the disclosure choices, and the last result (with its score trail) are saved in the server session (`practice.joke-coach.workshop.v1`). See `data.md`.

## Page 3: Practice (tab `practice`)

**Identity**

- Route: `/communicate/joke-coach`, tab `practice`.
- Source: `webui/src/features/practice/joke-coach/components/modes/PracticeMode.tsx`, with `ModeLayout.tsx` and `ReviewResult.tsx` for shared parts.
- Client component.

**Purpose**

- Practise telling or writing a joke: a drill, an attempt, a score, and the next drill.

**Layout regions**

1. "New session setup" form: the goal box, the optional joke box, and the disclosure "Level and focus (optional)" (skill level and practice focus).
2. Start button.
3. Session area: the current drill (Instructions, Practice joke, Drill prompt, "Success criteria and next steps"), the attempt box, and "Submit …" button.
4. Feedback area: "Working", "Gaps", "Focus next", and the score.
5. Attempt history and "Next drill".
6. Empty state ("No session yet") when nothing has started.

**On-screen text**

- Goal label: "What do you want to get better at?". Placeholder: "What do you want to achieve in this session?". Default value: "Write a tight five minutes of original material.".
- Joke label: "Your joke (optional)". Placeholder: "Paste a joke to practice with, or leave blank for a generated one.".
- Disclosure "Level and focus (optional)". Labels: "Skill Level", "Practice Focus". Placeholders: "Choose a level", "Choose a focus".
- Start button: "Start practice session" (no session yet) or "Start a new session" (a session exists). The latter asks first: a confirm naming the attempts that will be lost, with "Keep current session" as the other choice. The confirm ends "This cannot be undone.".
- Drill labels: "Instructions", "Practice joke", "Drill prompt", "Success criteria and next steps", "Check before you submit".
- Attempt box: label "Your attempt". Placeholder: "Write your attempt at this drill. Ctrl+Enter submits.".
- Submit buttons: "Submit attempt for feedback" (first attempt) or "Submit revised attempt".
- Next drill: "Next drill", while building: "Building next drill…". Hint when locked: "Submit an attempt to unlock the next drill.".
- Feedback labels: "Working", "Gaps", "Focus next".
- Empty state: title "No session yet". Description: "Describe a goal, such as "tighten my opening", and the coach sets a drill. Write an attempt, get feedback, then move to the next drill.".

**States**

- Empty: "No session yet" with the description above.
- Loading (drill): the setup button is disabled; the live area shows the wait with "Stop waiting".
- Loading (feedback): the submit button is disabled while the feedback is requested.
- Error: the message from the server is shown, and the attempt text is kept.
- Success: the drill or the feedback is shown. Next actions: "Submit revised attempt", "Next drill".

**Actions**

- "Start practice session" or "Start a new session": sends the goal, the joke (optional), the level and the focus. Asks first when a session exists.
- "Keep current session": closes the confirm and changes nothing.
- "Submit attempt for feedback" / "Submit revised attempt": sends the attempt for feedback. Required: a non-empty attempt ("Write your attempt before submitting"). Writes the daily activity record.
- "Next drill": builds a new drill from the last attempt's feedback (the gaps and the next focus).

**Data on this page**

- The setup, the current drill, the attempts, and the draft attempt are saved in the server session (`practice.joke-coach.practice.v2`). See `data.md`.

## Page 4: Saved (tab `saved`)

**Identity**

- Route: `/communicate/joke-coach`, tab `saved`.
- Source: `webui/src/features/practice/joke-coach/components/SavedJokes.tsx`, using `actions/saved.ts`.
- Client component.

**Purpose**

- Keep and reuse good jokes. The list is the person's "set list".

**Layout regions**

1. One-line description.
2. Empty state, or the list of saved jokes (newest first).
3. Each joke is a card: its source label, its text, and its actions.

**On-screen text**

- Description: "Your set list. Saved jokes are kept for your account and the active master subject.".
- Loading: "Loading saved jokes…".
- Error: "Could not load saved jokes." (fallback) or the server's message, with the button "Try again".
- Empty: title "No saved jokes yet". Description: 'Save a joke from Work on a joke, such as "Why do programmers prefer dark mode? Because light attracts bugs.", and it is kept here.'.
- Source labels: "Written by AI" (generate), "Rewrite" (rewrite), "Yours" (own).
- Buttons per joke: "Work on it", "Practice telling it", "Copy" (after copy: "Copied"), "Delete".
- Delete is two-step: the first press changes the button to "Confirm delete" and shows "Cancel". The button's name includes the start of the joke text. While deleting: "Deleting…".
- Error on delete: "Could not delete this joke." (fallback).

**States**

- Loading: "Loading saved jokes…".
- Empty: "No saved jokes yet" with the example.
- Error: the message, with "Try again" for the load.
- Success: the list. Next actions per joke: "Work on it", "Practice telling it", "Copy".

**Actions**

- "Work on it": opens Work on a joke with the joke in the box.
- "Practice telling it": opens Practice with the joke filled in.
- "Copy": copies the joke text to the clipboard.
- "Delete" then "Confirm delete": deletes the joke. "Cancel" closes the confirm. Not undoable.

**Data on this page**

- The saved jokes are read from the saved-joke file (see `data.md`).

## Open questions (flow)

- Whether the Practice "Start a new session" confirm text is quoted in full: the text is built in the source with a count of attempts. The pieces are quoted here; the full sentence was not rebuilt.
- Where each error message appears on the Work on a joke and Practice screens was not traced.
- The exact behaviour of "Copy" in the Saved tab was read from the code only.

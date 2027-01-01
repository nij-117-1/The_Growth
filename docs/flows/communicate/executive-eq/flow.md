# Executive EQ Simulator: flow

## The steps in order

1. The person opens `/communicate/executive-eq`. The page shows "Loading your meeting…" until the saved session has loaded.
2. If there is no active meeting, the **setup view** opens (page 1, section A).
   - Branch: if a meeting exists and the person has not asked for a new one, the **meeting view** opens instead (section B).
3. The person chooses the five fields (or leaves them on "Random") and presses "Start the meeting".
   - Branch: if the current meeting has work in it (a reply sent or a draft typed), a confirm asks "Start a new meeting?…" first. Cancelling keeps the meeting.
   - The server creates a new scenario. On success the meeting view opens, the NPC's opening line is the first entry of the conversation, and the page scrolls to the top.
   - Branch: on failure, the setup view stays open with the error message and the choices kept.
4. In the meeting view, the person writes a reply in the box and chooses one of three actions.
   - **Say it**: the reply goes to the NPC. The reply and the NPC's answer are added to the conversation. The draft is cleared. The scene header updates to the latest scene.
   - **Ask coach**: the reply is checked privately. Nothing is added to the conversation. The coach panel shows the review. One grade is added to the grade strip and the progress history.
   - **I'm stuck**: a suggested reply appears under the box, labelled as not sent. It is shown only while it still answers the NPC's latest line.
5. The person may use the suggestion ("Use as my draft"), which replaces the draft after a confirm when the draft is not empty.
6. The person may press "New meeting" to start again (back to step 2), or "Discard this simulation" to end the meeting (back to step 2, with the setup view open).
7. The person may press "Clear history" in the Debrief panel, which clears all grades after a confirm.

Sub-steps for the account toggle:

- The checkbox "Keep my results on my account" is on the setup view.
  - Turning it on copies the progress history to the account.
  - Turning it off asks "Stop saving and delete these results from your account? This device keeps its own list." and, if confirmed, deletes the account copy.

## Page A: setup view

**Identity**

- Route: `/communicate/executive-eq` (the same URL as page B; the view switches inside the page).
- Source: `webui/src/features/practice/executive-eq/components/setup/SetupForm.tsx`, shown by `components/pages/ExecutiveEqPage.tsx`.
- Route group: `(authenticated)` (not in the URL). Server page file `webui/src/app/(authenticated)/communicate/executive-eq/page.tsx`. The setup form is a client component ("use client").

**Purpose**

- Choose the scene of a new practice meeting. Every field defaults to "Random", so one press starts a meeting.

**Layout regions**

1. Back button "Back to your meeting" (only when a meeting exists).
2. Heading and one-paragraph introduction.
3. Example card (a worked example of blunt and subtle wording).
4. The form card: the narrative field, the two-column row (skill and difficulty), the role and industry disclosure, the error box, the start button, and the footer note.
5. Below the form: the "Save my results" checkbox (`SaveToggle`).

**On-screen text**

- Heading: "Executive EQ Simulator"
- Introduction: "Practise holding your position in senior meetings without burning the relationship: say what you mean through subtext, then see how it landed."
- Example card: "Example", "They ask:" followed by “Is the launch still on for Friday?”, "Too blunt:" followed by “No, we found a serious bug.”, "With subtext:" followed by “We won’t put our name on anything that isn’t ready. You’ll have a firm date from me tomorrow.”
- Field labels: "What do you need to pull off?", "Skill to practise", "Difficulty", "Your role", "Industry".
- Disclosure title: "Your role and industry (set)" when either is set, otherwise "Your role and industry (optional)".
- Placeholders (custom text): "e.g. Tell my director the team is overloaded", "e.g. Delivering bad news to a peer", "e.g. Friendly but skeptical", "e.g. Head of Procurement", "e.g. Aerospace, Telecoms".
- Start button: "Start the meeting". While waiting: "Setting the scene…".
- While waiting, a second button: "Stop waiting".
- Footer note: "The meeting and coaching are AI-generated. Your choices and replies are sent to the AI model, so leave out personal or confidential details."
- Checkbox: "Keep my results on my account". Footnote: "Scores, levels and titles only, never the conversation. Turning it off deletes the account copy."
- Help under a preset (source `lib/options.ts`). For example, skill "Diplomatic refusal": "Say no to a request without losing the relationship." For custom text: "Your own wording. The model will follow it as written."

**States**

- Empty (first visit): all five fields show "Random". The example card is always shown, so the person always sees a real example.
- Loading: the start button shows "Setting the scene…" with a spinner and a "Stop waiting" button. The screen's live region says "Setting the scene.".
- Error: the message from the server is shown in a `role="alert"` box. The choices are kept.
- Success: the page switches to page B.

**Actions**

- "Start the meeting": validates the form, asks for a confirm if the current meeting has work, then calls the start action.
- "Stop waiting": stops waiting for the reply. The server call itself is not cancelled.
- "Back to your meeting": returns to page B without starting a new meeting. Visible only when a meeting exists.

**Data on this page**

- The five form values and how they are stored: see `data.md`, records `Setup form values` and `Scenario`.

## Page B: meeting view

**Identity**

- Route: `/communicate/executive-eq` (same URL as page A).
- Source: `webui/src/features/practice/executive-eq/components/results/ExecutiveEqBoard.tsx`, with `CoachFeedbackPanel.tsx`, `DebriefPanel.tsx`, and `GradeTrail.tsx`.
- Client component.

**Purpose**

- Play the meeting: read the scene, write a reply, and decide whether to send it to the NPC or to the coach.

**Layout regions**

1. Header: the small label "Executive EQ Simulator", the scenario title with an "AI-generated" badge, and the "New meeting" button.
2. Grade strip: "Your coach grades" and the last ten grades, shown only when there is at least one grade.
3. Two-column area (desktop): left, the scene card with the "You:", "Goal:", and "Across the table:" lines and two disclosures ("Scene and stakes", "Spoiler: their hidden motive"); right, the conversation and the reply box.
4. Coach panel (below the conversation): the latest review or the example review.
5. Debrief panel (bottom): the trend and the recent grades, with "Clear history".

**On-screen text**

- Grade strip: "Your coach grades". Grade list label: "Coach grades, oldest first".
- Scene card: "You:" and "Goal:" labels (the text after the label is the player's role and goal, with trailing full stops removed); "Across the table:" followed by the NPC name and title.
- Disclosure "Scene and stakes": sections "At stake" and "Right now".
- Disclosure "Spoiler: their hidden motive" (closed by default): rows "Personality", "Hidden motive", "Tell".
- Conversation heading: "Conversation". Copy button: "Copy transcript". After copy: "Copied" and the live text "Transcript copied.". On failure: "Could not copy. Select the text instead.".
- Reply box: placeholder "Say it without saying it…", accessible name "Your reply".
- Buttons: "I’m stuck" (while waiting for a hint: "Thinking…"), "Ask coach", "Say it". Stop button while a request runs: "Stop waiting".
- Note under the buttons: “Ask coach” checks your reply privately. “Say it” sends it, and the note says both go to the AI model.
- Stopped notice: "Stopped waiting for the coach. Your draft is kept." or "Stopped waiting for the reply. Your draft is kept.".
- Suggested reply: label "Suggested reply · AI-generated · not sent", button "Use as my draft".
- NPC wait status (live region): "Waiting for their reply.".
- Coach panel: heading "Coach (AI)". While waiting: "Checking subtext, status and strategy…". The empty state shows "Example of a review (not AI output)" with a fixed example, which is labelled as not AI output.
- Coach review sections: "Reading the subtext", "Why this grade" (a disclosure), "What worked", "What to fix", "Next time", "A stronger way to say it".
- Debrief: "Clear history" button. Trend lines start with "Improving:", "Steady:", or "Slipping:" (full texts in `components/results/DebriefPanel.tsx`). Label "Recent grades, oldest first".
- Hidden motive disclosure text: see the source.

**States**

- Empty (no reply yet): the conversation shows the NPC's opening line only. The coach panel shows the example review, labelled as not AI output.
- Loading:
  - Coach: "Checking subtext, status and strategy…" in the coach panel. The reply box is disabled.
  - NPC: "Waiting for their reply." (live region). Reply box disabled.
  - Hint: the "I’m stuck" button shows "Thinking…".
- Error:
  - Coach and NPC errors are shown next to the reply box (`coachError`, `npcError`). The draft is kept.
  - Hint errors are shown next to the suggestion area (`hintError`).
- Success:
  - Coach success: the coach panel shows the review, the grade strip gets one more chip, and the progress history grows by one.
  - NPC success: the reply and the NPC line are added to the conversation, and the draft is cleared.
  - Next actions shown: "Copy transcript", "Use as my draft" (for a suggestion), "Ask coach", "Say it", "New meeting".

**Actions**

- "Ask coach": sends the reply to the coach. The NPC does not answer and the conversation does not change. Not confirmed (it does not discard anything).
- "Say it": sends the reply to the NPC. The conversation grows. Not confirmed.
- "I’m stuck": requests one suggested reply. Nothing is sent.
- "Use as my draft": replaces the draft with the suggestion. Confirm text if the draft is not empty: "Replace your current draft with this line? Your draft will be lost.".
- "New meeting": opens page A. If the meeting has work, the confirm text is "Start a new meeting? This discards the current conversation and your draft. This cannot be undone.".
- "Discard this simulation" (from the reset control in the draft status bar): confirm text "Discard this simulation? Its conversation, your draft, and its coach feedback will be lost. Your progress history is kept.".
- "Clear history" (Debrief): confirm text "Clear the coach grade history across all meetings? This cannot be undone.". Also clears the account copy when the toggle is on.
- Keyboard: the note under the buttons says "(Ctrl or ⌘ + Enter)" next to the send buttons. Which action that shortcut triggers was not checked.

**Data on this page**

- The conversation, the draft, the latest coach review, the grades, and the scene: see `data.md`.

## Open questions (flow)

- The exact confirm text for the draft reset control comes from `DraftStatus` (`webui/src/features/learning/explainer/components/DraftStatus.tsx`) and was not read; it is not quoted here.
- Keyboard behaviour for "Ask coach" versus "Say it" under Ctrl or ⌘ + Enter was read from the code only.

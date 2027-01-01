# Executive EQ Simulator: requirements

Status meanings: **Built** (the code does it), **Partial** (the code does part of it), **Not built** (asked for but missing), **Unknown** (the code exists but was not run or checked here).

## Functional requirements

- **executive-eq-FR-01**: The person can start a meeting from five settings, each of which may be "Random" or custom text.
  - Status: Built.
  - Acceptance: with every field on "Random", pressing "Start the meeting" shows a meeting with a title and the NPC's opening line.
  - Source: `webui/src/features/practice/executive-eq/components/setup/SetupForm.tsx`; `webui/src/features/practice/executive-eq/actions/index.ts` (`startScenarioAction`).

- **executive-eq-FR-02**: A custom value is limited to 150 characters and a chosen value is kept exactly as typed.
  - Status: Built.
  - Acceptance: a 151-character value is refused with "Keep custom values under 150 characters"; a typed role appears in the header as typed (trailing full stops removed).
  - Source: `webui/src/features/practice/executive-eq/types/index.ts` (`CustomTextSchema`); `actions/index.ts` (`chosen`).

- **executive-eq-FR-03**: "Say it" sends the reply to the NPC, and the NPC's answer and the scene update. The coach does not see the NPC's answer as coaching.
  - Status: Built.
  - Acceptance: after "Say it", the conversation grows by two entries (the person's reply, then the NPC's line), and the draft is empty.
  - Source: `ExecutiveEqPage.tsx` (`npcTurn`, `handleSubmitToNpc`); `actions/index.ts` (`turnAction`).

- **executive-eq-FR-04**: "Ask coach" grades the reply privately. The conversation does not change.
  - Status: Built.
  - Acceptance: after "Ask coach", the conversation is unchanged, the coach panel shows a grade from A to F, and the grade strip gains one chip.
  - Source: `ExecutiveEqPage.tsx` (`coach`, `handleSubmitToCoach`); `actions/index.ts` (`evaluateResponseAction`).

- **executive-eq-FR-05**: The coach review shows the strategic grade, the status impact, strengths, flaws, a stronger line, and a coaching tip.
  - Status: Built.
  - Acceptance: a review shows the five headed parts ("What worked", "What to fix", "Next time", "A stronger way to say it", "Why this grade").
  - Source: `components/results/CoachFeedbackPanel.tsx`.

- **executive-eq-FR-06**: The suggested reply is shown as not sent, and it only appears while it answers the NPC's latest line.
  - Status: Built.
  - Acceptance: a suggestion is labelled "Suggested reply · AI-generated · not sent", and after the NPC speaks again the old suggestion is not shown.
  - Source: `ExecutiveEqPage.tsx` (`visibleHint`, `HintState.forStatement`); `ExecutiveEqBoard.tsx`.

- **executive-eq-FR-07**: Replacing the draft with a suggestion asks first when the draft is not empty.
  - Status: Built.
  - Acceptance: with a non-empty draft, "Use as my draft" shows the confirm "Replace your current draft with this line? Your draft will be lost."; cancelling keeps the draft.
  - Source: `ExecutiveEqPage.tsx` (`handleUseHint`).

- **executive-eq-FR-08**: Discarding a meeting or starting a new one asks first when there is work in it.
  - Status: Built.
  - Acceptance: with a sent reply or a draft, "Discard this simulation" and "New meeting" each show their confirm text; cancelling changes nothing.
  - Source: `ExecutiveEqPage.tsx` (`discardSimulation`, `handleStart`).

- **executive-eq-FR-09**: The draft survives a page reload.
  - Status: Unknown.
  - Acceptance: type a draft, reload the page, and the draft is still there.
  - Source: `ExecutiveEqPage.tsx` (`persisted`, `session`); `webui/src/features/learning/explainer/hooks/usePersistedState.ts`. Read in code only, not run.

- **executive-eq-FR-10**: The coach grades build up across meetings, and the person can clear them after a confirm.
  - Status: Built.
  - Acceptance: after two reviews in two meetings, the Debrief panel lists both grades, oldest first; "Clear history" asks "Clear the coach grade history across all meetings? This cannot be undone." and empties the list.
  - Source: `ExecutiveEqPage.tsx` (`progress`, `handleClearProgress`); `components/results/DebriefPanel.tsx`.

- **executive-eq-FR-11**: The progress list keeps at most the last 50 grades.
  - Status: Built.
  - Acceptance: after 51 reviews, 50 entries remain.
  - Source: `ExecutiveEqPage.tsx` (`MAX_PROGRESS`, `.slice(-MAX_PROGRESS)`).

- **executive-eq-FR-12**: The person can choose to keep the grades on their account. Turning it off asks first and deletes the account copy.
  - Status: Built.
  - Acceptance: with the toggle on, a new review adds an item to the account history; turning it off shows the confirm "Stop saving and delete these results from your account? This device keeps its own list." and, when confirmed, the account copy is removed.
  - Source: `ExecutiveEqPage.tsx` (`SaveToggle`, `useAccountHistory`); `webui/src/features/people/components/SaveToggle.tsx`; `webui/src/features/people/lib/store.ts` (`people.history.executive-eq`).

- **executive-eq-FR-13**: Each day with coach reviews adds one activity record.
  - Status: Built.
  - Acceptance: two reviews on the same day produce one activity record with the key `practice:executive-eq:<day>`.
  - Source: `actions/index.ts` (`recordActivity` call in `evaluateResponseAction`).

- **executive-eq-FR-14**: The hidden motive is hidden until the person opens it.
  - Status: Built.
  - Acceptance: the "Spoiler: their hidden motive" disclosure is closed on first view.
  - Source: `ExecutiveEqBoard.tsx` (comment "Closed by default").

- **executive-eq-FR-15**: The person can stop a slow request without losing the draft.
  - Status: Built.
  - Acceptance: while waiting, "Stop waiting" is shown, and afterwards the text "Your draft is kept." appears.
  - Source: `ExecutiveEqBoard.tsx`; `ExecutiveEqPage.tsx` (`coach.cancel`, `npcTurn.cancel`, `start.cancel`).

- **executive-eq-FR-16**: The AI-generated nature and the data sent to the model are stated on the setup screen and the board.
  - Status: Built.
  - Acceptance: the setup footer says "The meeting and coaching are AI-generated." and the board says the replies go to the AI model.
  - Source: `SetupForm.tsx`; `ExecutiveEqBoard.tsx`.

## Non-functional requirements

- **executive-eq-NFR-01 (accessibility)**: Every control is keyboard-reachable, the reply box has the accessible name "Your reply", and errors use `role="alert"`. Touch targets are 44px on phones.
  - Status: Partial (code reads as compliant; not tested with a screen reader or at phone widths).
  - Source: `SetupForm.tsx`, `ExecutiveEqBoard.tsx`, `webui/AGENTS.md` (UI rules).

- **executive-eq-NFR-02 (language)**: All on-screen text is English.
  - Status: Built.
  - Source: `webui/src/features/practice/executive-eq/` (string literals).

- **executive-eq-NFR-03 (retention)**: Working state (the meeting and the draft) lasts until it is discarded or replaced. The account copy lasts until it is cleared or the toggle is turned off. Progress is capped at 50 grades.
  - Status: Built.
  - Source: `ExecutiveEqPage.tsx` (`MAX_PROGRESS`); `webui/src/features/people/lib/store.ts` and `model.ts` (`MAX_ITEMS = 50`).

- **executive-eq-NFR-04 (privacy of AI use)**: The text the person types is sent to the AI model, and the app says so. No conversation text is stored on the account.
  - Status: Built.
  - Source: `SetupForm.tsx` footer; `ExecutiveEqBoard.tsx` note; `webui/src/features/people/lib/model.ts` (`eqItem` holds only id, time, grade and status).

- **executive-eq-NFR-05 (performance)**: Not measured. Each AI call can take several seconds, and the app shows a waiting state and a stop control during each call.
  - Status: Unknown.
  - Source: `ExecutiveEqBoard.tsx` (waiting states); no timing test exists in the folder.

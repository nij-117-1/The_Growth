# Signal Desk: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **SIGNAL-DESK-FR-01**: The person makes a set of eight messages at level 1, 2, or 3.
  - Status: Built.
  - Acceptance check: choose "3. Symbol systems" and press "New set of 8"; eight slips appear, numbered #1 to #8.
  - Source: `SignalDesk.tsx`; `signal-actions.ts` (`newSetAction`); `lib/signals.ts` (`buildSet`, `SET_SIZE`).
- **SIGNAL-DESK-FR-02**: Each set has three to five coded messages, one clean routine report, and the rest clean decoys.
  - Status: Built.
  - Acceptance check: make several sets; the marked review shows three to five coded messages each time.
  - Source: `lib/signals.ts` (`buildSet`, `coded = rng.int(3, 5)`, `DECOYS`).
- **SIGNAL-DESK-FR-03**: Each level uses only the codes listed for it.
  - Status: Built.
  - Acceptance check: at level 1, the coded messages use only "Reversed text" or "First-letter message" in the review.
  - Source: `lib/signals.ts` (`SIGNAL_KINDS`).
- **SIGNAL-DESK-FR-04**: The person judges each message as clean or coded, with the buttons or the keys 1 and 2.
  - Status: Built.
  - Acceptance check: press "Coded" on #1; the slip reads "coded"; press key 1 on #2; the slip reads "clean".
  - Source: `SignalPlay.tsx` (`onJudge`, `onKeyDown`).
- **SIGNAL-DESK-FR-05**: The next open message is opened after each judgement.
  - Status: Built.
  - Acceptance check: judge #1; the open message becomes #2.
  - Source: `SignalDesk.tsx` (`judge`).
- **SIGNAL-DESK-FR-06**: "Mark the set" is available only when all eight are judged.
  - Status: Built.
  - Acceptance check: with seven judged, "Mark the set" is disabled and the status reads "7 of 8 judged".
  - Source: `SignalPlay.tsx` (`disabled={pending || judged < texts.length}`).
- **SIGNAL-DESK-FR-07**: Marking scores the set on the server against the set's own answers, and shows each message's answer and reason.
  - Status: Built.
  - Acceptance check: mark a set; the review heading reads "{n} of 8 judged correctly", and each message shows "was coded" or "was clean" with its reasons.
  - Source: `signal-actions.ts` (`markSetAction`); `SignalReview.tsx`.
- **SIGNAL-DESK-FR-08**: A set is counted once. Marking the same set again does not add to the record.
  - Status: Built.
  - Acceptance check: the record's "done" list holds the set id once; the counts do not change on a repeat.
  - Source: `lib/signals.ts` (`addSet`, `record.done.includes(id)`); `lib/store.ts` (`addSignalSet`).
- **SIGNAL-DESK-FR-09**: The record shows the share of coded messages caught and of clean messages wrongly flagged.
  - Status: Built.
  - Acceptance check: after one marked set, the panel reads "Coded messages caught: {n}%" and "Clean messages wrongly flagged: {n}%".
  - Source: `SignalRecordPanel.tsx` (`rate`).
- **SIGNAL-DESK-FR-10**: The record shows the latest sets and the catch count for each code.
  - Status: Built.
  - Acceptance check: after a marked set, "Latest sets, oldest first" and "Caught by code" show the set and its codes.
  - Source: `SignalRecordPanel.tsx`; `lib/signals.ts` (`addSet`, `setDetail`).
- **SIGNAL-DESK-FR-11**: A perfect set offers the next level up, when there is one.
  - Status: Built.
  - Acceptance check: mark a level 1 set with all eight right; "Try level 2: Letter substitution" is shown.
  - Source: `SignalReview.tsx` (`harder`).
- **SIGNAL-DESK-FR-12**: Judged work is not discarded without a confirm that names the count.
  - Status: Built.
  - Acceptance check: judge two messages and press "New set"; the button reads "Discard 2 judged and start a new set"; "Keep this set" cancels.
  - Source: `SignalDesk.tsx` (`confirming`).
- **SIGNAL-DESK-FR-13**: The open set survives a reload in this browser.
  - Status: Built in the code. Not run in a browser.
  - Acceptance check: judge three messages, reload the page; the three verdicts are still shown.
  - Source: `SignalDesk.tsx` (`useStoredText`, `parseWork`).
- **SIGNAL-DESK-FR-14**: The test bench runs a test on the open message and does not change any verdict.
  - Status: Built.
  - Acceptance check: press "Read backwards"; the result shows the message reversed; the slip's verdict is unchanged.
  - Source: `SignalPlay.tsx` (`probe`); `lib/probes.ts`.
- **SIGNAL-DESK-FR-15**: A set that belongs to another account, or a damaged token, is refused.
  - Status: Built.
  - Acceptance check: mark a set with another account's token; the alert reads "This set belongs to another account. Start a new set."
  - Source: `signal-actions.ts` (`markSetAction`).

## Non-functional

- **SIGNAL-DESK-NFR-01**: The owner comes from the server session for every set and every marking.
  - Status: Built.
  - Acceptance check: both actions call `validateIdentity()`.
  - Source: `webui/src/features/gym/codes/signal-actions.ts`.
- **SIGNAL-DESK-NFR-02**: No AI is used, and no typed text is sent to a model.
  - Status: Built.
  - Acceptance check: the page says "No AI is used on this page."; no AI import is in the Signal Desk files.
  - Source: `SignalDesk.tsx`; `signal-actions.ts`.
- **SIGNAL-DESK-NFR-03**: The answers are not sent to the browser until the set is marked.
  - Status: Built.
  - Acceptance check: inspect the new-set response; it holds a token and eight texts only. No "coded" flags or reasons are present.
  - Source: `signal-actions.ts` (`newSetAction`).
- **SIGNAL-DESK-NFR-04**: A practice-history write failure does not stop the record from counting.
  - Status: Built.
  - Acceptance check: with the practice log failing, the marking still returns the review and the record is saved.
  - Source: `signal-actions.ts` (`try` around `logPractice` and `recordSession`).
- **SIGNAL-DESK-NFR-05**: The verdict buttons are 56px tall on phones, and slips are at least 56px tall.
  - Status: Built in the code. Not measured on a phone.
  - Acceptance check: measure "Clean", "Coded", and a slip at 390px wide.
  - Source: `SignalPlay.tsx` (`h-14`, `min-h-14`).

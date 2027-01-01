# Wait ten minutes: requirements

## Functional

- **WAIT-FR-01 (Built).** The person can park words for 600 seconds, and the screen shows the time left as minutes and seconds with a leading zero on seconds.
  - Acceptance: park with any text. The clock starts at 10:00 and counts down.
  - Source: `webui/src/features/gym/feel/lib/wait.ts` (WAIT_SECONDS, formatClock); `WaitTen.tsx`.
- **WAIT-FR-02 (Built).** The parked words and clock survive a page reload in the same tab, and are not sent to the server while waiting.
  - Acceptance: park, reload during the wait. The words and time left are still there. No request goes to the server while the clock runs.
  - Source: `webui/src/features/gym/feel/lib/wait-store.ts`; `WaitTen.tsx` (parked text and note).
- **WAIT-FR-03 (Built).** "Stop waiting and edit" returns the words to the box and ends the wait.
  - Acceptance: press the button while waiting. The text is in the box, and the screen is in the write phase.
  - Source: `WaitTen.tsx` (stopWaiting).
- **WAIT-FR-04 (Built).** After ten minutes the person chooses one of: "Do it calmly", "Change it", "Let it go".
  - Acceptance: wait to zero. Three choice chips appear under "Ten minutes are up. What now?".
  - Source: `WaitTen.tsx` (CHOICES, choose).
- **WAIT-FR-05 (Built).** An optional strength from 1 to 5 before the wait and after it. Strengths are saved as a moment only with "Do it calmly" or "Let it go" and both strengths set.
  - Acceptance: set both, choose "Let it go". One moment with action "wait" is stored. Leave one out: no moment.
  - Source: `wait.ts` (outcomeOf); `actions/inner.ts` (saveMomentAction).
- **WAIT-FR-06 (Built).** "Change it" puts the words back in the box and starts a new wait without saving a moment.
  - Acceptance: choose "Change it". The words are in the box with the notice "Edit what you parked, then park it again if you still want to wait." and a drill record exists.
  - Source: `WaitTen.tsx` (choose, "change" branch); `wait.ts`.
- **WAIT-FR-07 (Built).** A finished wait with no strengths, or "Change it", leaves an activity entry labelled "Waited before acting".
  - Acceptance: choose "Let it go" without strengths. The activity log shows "Waited before acting" for today.
  - Source: `actions/inner.ts` (recordDrillAction).
- **WAIT-FR-08 (Built).** A safety note appears when the words match a danger phrase, in English or one of the listed other languages.
  - Acceptance: type a phrase from the list in `safety.ts`. The alert "You matter, and you don't have to handle this alone." appears.
  - Source: `webui/src/features/gym/feel/lib/safety.ts`; `SafetyNote.tsx`.
- **WAIT-FR-09 (Built).** Two-minute steps for the "wait" action can be started while waiting.
  - Acceptance: press "Start 2-minute timer". The button changes to "Stop timer" and a time shows. At two minutes "Time is up." appears.
  - Source: `TwoMinutes.tsx`; `calm.ts` (ACTIONS.wait).
- **WAIT-FR-10 (Not built).** A failed choice save shows a plain error message and keeps the person's choice on screen.
  - Acceptance: make the server action fail. An alert with a plain message appears and the choice can be retried.
  - Source: `webui/AGENTS.md` (UI and UX rules, error state). The code ignores save failures in `WaitTen.tsx` (choose).

## Non-functional

- **WAIT-NF-01 Accessibility (Built).** The progress bar has a label and a value text, the message line is a status region, and the safety note is an alert. Chips are keyboard-reachable radio controls.
  - Source: `WaitTen.tsx`; `Chip.tsx`.
- **WAIT-NF-02 Reduced motion (Built).** The progress bar's width animation is removed when reduced motion is set.
  - Source: `WaitTen.tsx` (progress bar classes).
- **WAIT-NF-03 Privacy (Built).** The words are never sent to the server by this screen.
  - Source: `WaitTen.tsx` (note under the box); `actions/inner.ts` (no text field in saved records).
- **WAIT-NF-04 Language (Built).** Screen text is in English. The danger-word check also lists a few phrases in Spanish, French, German and Hindi.
  - Source: `safety.ts`.

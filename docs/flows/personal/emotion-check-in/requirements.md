# Emotion check-in: requirements

## Functional

- **CHECKIN-FR-01 (Built).** Save a check-in with a family, one of its words, a strength from 1 to 5, and optional trigger and need.
  - Acceptance: choose "Afraid", "Nervous", "Medium". The save hint reads "Saving: Afraid, Nervous, medium." and "Save check-in" is enabled.
  - Source: `webui/src/features/gym/feel/components/CheckIn.tsx`; `types.ts` (checkInSchema).
- **CHECKIN-FR-02 (Built).** The server refuses a word that does not belong to the chosen family.
  - Acceptance: send family "sad" with feeling "Nervous" (from the server call). The reply is "Pick a feeling and how strong it is." and nothing is saved.
  - Source: `types.ts` (refine); `actions/checkin.ts` (saveCheckInAction).
- **CHECKIN-FR-03 (Built).** "Same as last time" fills the family, word, and strength from the latest check-in, and leaves the trigger and need blank. Nothing is saved.
  - Acceptance: after one check-in "Sad, Lonely, Strong", the button reads "Same as last time: Lonely, strong". Pressing it fills the form and the history count does not change.
  - Source: `CheckIn.tsx` (prefill); `lib/checkin-summary.ts` (repeatCheckIn).
- **CHECKIN-FR-04 (Built).** With no history, an example fills the form in one tap. Nothing is saved until the person saves.
  - Acceptance: press "Use this example". The form shows Afraid, Nervous, Medium, "Before a meeting", "Clarity". The history count stays at zero.
  - Source: `CheckIn.tsx` (EXAMPLE, prefill).
- **CHECKIN-FR-05 (Built).** The history summary shows the total, the number in the last seven days, and the most common family.
  - Acceptance: with three check-ins, the summary reads "3 saved · 3 in the last 7 days · most often afraid" (when Afraid is most common).
  - Source: `lib/checkin-summary.ts` (summariseCheckIns); `CheckIn.tsx`.
- **CHECKIN-FR-06 (Built).** After a save, one two-minute action that fits the family and strength is shown, with a question on how strong it is now.
  - Acceptance: save "Afraid" at "Medium". The action "Slow breathing" and the question appear. Choosing "Mild" saves a moment with change "better".
  - Source: `MatchedAction.tsx`; `lib/calm.ts` (matchAction, changeFrom).
- **CHECKIN-FR-07 (Built).** Each check-in can be deleted with two taps, and all can be deleted together.
  - Acceptance: press Delete once; the label reads "Tap again to delete “{word}”". Press again; the row disappears and "Deleted." shows.
  - Source: `CheckIn.tsx`; `actions/checkin.ts` (deleteCheckInAction).
- **CHECKIN-FR-08 (Built).** A safety note shows when the trigger or need contains a danger phrase.
  - Acceptance: type a phrase from the list in `safety.ts` into "What set it off?". The safety note appears.
  - Source: `lib/safety.ts`; `CheckIn.tsx`.
- **CHECKIN-FR-09 (Built).** Each save is recorded in the activity log as "Emotion check-in".
  - Acceptance: after a save, the activity log shows "Emotion check-in" for today.
  - Source: `webui/src/features/gym/feel/actions/checkin.ts`.
- **CHECKIN-FR-10 (Built).** The app makes no AI model call.
  - Acceptance: the save, delete, and moment actions make no request to an AI service.
  - Source: files in `webui/src/features/gym/feel/` used by this screen (`actions/checkin.ts`, `actions/inner.ts`, `components/CheckIn.tsx`, `components/MatchedAction.tsx`, `lib/checkin-summary.ts`, `lib/calm.ts`); none imports AI code.

## Non-functional

- **CHECKIN-NF-01 Accessibility (Built).** Choices are real radio controls; need buttons carry a pressed state; the status line is a status region; the error is an alert region.
  - Source: `CheckIn.tsx`; `Chip.tsx`.
- **CHECKIN-NF-02 Privacy (Built).** The check-in is saved to the person's account and is labelled as not sent to any AI.
  - Source: `CheckIn.tsx` (practice line).
- **CHECKIN-NF-03 Size limits (Built).** Feeling text is up to 40 characters, trigger up to 1000, need up to 200.
  - Source: `types.ts` (checkInSchema); `CheckIn.tsx` (maxLength).

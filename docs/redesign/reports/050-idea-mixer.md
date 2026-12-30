# 050 Idea Mixer (/create/mixer)

Goal: a person gets two unrelated things, writes one idea that joins them, and keeps it (save it, or try it this week). Partly achieved today: spinning worked, but the rest was weak.

## What was wrong
- "New pair" and "Ask AI for two things" were two equal outline buttons, so the main action was unclear.
- The empty idea box had only a placeholder, no real example.
- Save and Try sat in a side column; on phones they were below the fold, and the disabled Save gave no reason why.
- No view of past mixes; a save ended with one line of text.

## What changed
- One filled primary action, "Mix two new things" (was "New pair"). "Ask AI for two things" is the secondary choice, with its data note beside it. When an unsaved idea would be cleared, the label says "Mix new (clears your idea)".
- The two words sit side by side with a "+" on wide screens and stack on phones.
- Empty idea box: a worked example shown above the question, hidden once you type.
- Save is disabled with a reason shown: "Write your idea to save it or get feedback."
- "Your saved mixes": a collapsed list of the 5 newest saved mixes, read on the server and refreshed after each save. A read failure shows a plain alert.
- Phone order: words, then the mix buttons, the idea, Save and Try, then saved mixes.
- Loading names the step: "Asking AI for two new things. Your words stay here until it answers."
- Kept: spin, undo ("Put my last pair back"), AI pairs with checks, Try it this week, saved data format and keys, server actions.
- Removed: nothing. Shared `SavePanel` and `useSaveAttempt` are used by Idea Gym, so they are not edited.

## Files
- `webui/src/features/gym/create/components/Mixer.tsx` (adopted-design comment added)
- `webui/src/app/(authenticated)/create/mixer/page.tsx` (reads the user's saved attempts on the server)
- `webui/src/features/gym/create/lib/mixer-history.ts` and `.test.ts` (new, pure)
- `test_setup/e2e/specs/create-mixer.spec.ts` (button renamed; 2 checks added)

## Verified
- `npx tsc --noEmit -p .` in webui: no errors.
- `mixer-history.test.ts` (node:test): 4 of 4 pass.
- Playwright `create-mixer.spec.ts` on QA 8120: 7 of 7 pass.
- Screenshots at 1366 and 390, light and dark, empty, saved, and AI-error states: no sideways overflow, no console errors. Images read by eye.
- qa050: a saved idea appears in the saved-mixes list at both widths.

## Not verified
- Keyboard walk-through and screen reader.
- Contrast measured: not measured. White text on the primary green is the open owner decision from 001, and it applies to the new Mix button too.
- AI success path (new pair from the model, "Written by AI" label): QA has dummy model keys, so only the error path was seen.
- Reduced motion: no animation added; the existing spinner uses motion-reduce.
- Lint: not run (not asked).

## Notes on existing behaviour (not changed)
- Each browser keeps its own saved-id, so saving from a new browser creates another record. The list shows them as they are.
- Attempts have no master-subject field, so saved mixes are scoped to the user and exercise, not to the active subject.

## Shared requests
- None required. A future change to `SavePanel` could show the disabled reason itself (I put it in Mixer instead).

## Open decisions for the owner
- Should saved mixes be filtered to the active subject? That needs a subject field on attempts, which is a data change.
- Primary green with white text (001): the new Mix button uses the same colour.

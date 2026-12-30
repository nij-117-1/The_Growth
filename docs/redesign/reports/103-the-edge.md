# 103 The Edge (/gym/edge)

Goal: a person picks one skill, makes a call on whether they will clear the next bar, types an answer against a clock, and sees which rule broke so they drill only that. The point is proof of getting better at a hard skill, such as saying no politely or explaining an idea.

Is it achieving it: Partly. The loop works, and the page is honest about what is measured (time, words) and what AI judges. But a new person met a disabled input and one sentence, with no example and no list of the steps. The levels were hidden until a bar was open. On phones the lines list sat below the whole bar. The AI-written task and what is sent to the model were not stated where they mattered.

## What was wrong
- Empty state: a disabled field and one line of text. No example, no steps.
- The ten levels could not be seen before starting.
- Phones: the lines list was below the current bar, so switching lines meant scrolling past it.
- The task was not labelled as AI-written; the send and drill actions did not say what leaves the device.
- Calls summary read "You were sure 0 times and missed 0", which was awkward.
- Loading and error were plain text lines, not the shared states.
- The phone placeholder was cut off.

## What changed
- Shared `PageHeader` and `FeaturePage`. The current bar is in the main column; lines and the add form are in a side column on desktop.
- Phones: a compact line switcher above the bar (44px buttons). The long list is hidden on phones.
- Empty state: three numbered steps and three starter skills. One tap adds a starter line (it can be removed as usual). This is my choice, not something you asked for.
- "All 10 levels" disclosure, with cleared and next markers.
- "Make your call first. The task appears after it, and the clock starts then."
- Task labelled "Task, written by AI". The send button's note says the task and answer go to the model.
- Drill note says what is sent and that nothing is saved.
- Calls summary in plain sentences.
- Loading and errors use the shared `LoadingState` and `ErrorState`.
- Added pure helpers `LEVEL_CHANGES` and `times()` in `lib/ladder.ts`, with tests.
- Unchanged: server actions, stored data format, judging rules, timing, word limits.

## Verified
- `ladder.test.ts`: 8 of 8 pass (`node:test` via jiti).
- `npx tsc --noEmit -p .`: no errors in `features/gym/edge` or the page. Five errors remain in `features/gym/feel/lib/record.test.ts`, another agent's folder.
- QA screenshots at 1366 and 390 (light: empty, filled, open bar; dark: filled, desktop). No sideways overflow, no console errors.
- QA walk-through as qa103: a starter tap adds a line and opens level 1; Stop, then tap again, counts as a miss and the calls summary updates; on a 390 phone, the switcher shows two 44px buttons and a tap changes the selected line.
- `gym-edge.spec.ts` (updated for the new calls wording, plus a starter test): all 7 pass when run in small groups. No single clean serial run: full-file runs hit the sign-in limiter and two tests waited past 10 seconds on a slow server (lines list stuck on "Loading your lines…" while other agents' edits recompiled). Each failing test passed on rerun.

## Not verified
- Model judging in QA. "Yes, I will" and "Send it" never returned within about seven minutes; the page stayed on "Setting your bar…". So the model error state and the judged result were not seen on screen. Those code paths are unchanged apart from the shared state components. The shared AI helper has a 90-second timeout with one retry, so a real failure should appear.
- Dark mode for the empty and open-bar states, and phone dark.
- Keyboard walk-through and screen reader. Contrast not measured; the white-on-primary question from the foundation report still stands.
- Very long tasks and answers near the 4000-character limit.
- A clean full-file serial run of `gym-edge.spec.ts` (see Verified).

## Shared requests
None.

## Open decisions for the owner
- Starter skills add in one tap. Say if you would rather they fill the box first so the person names it.
- The spec signs in as `e2e359`. Its sign-in limiter counts every attempt, so repeated reruns lock the account for 15 minutes. This is why the spec run may need a wait.

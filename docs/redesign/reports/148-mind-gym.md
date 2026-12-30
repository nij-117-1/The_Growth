# 148 Mind Gym: /gym, /gym/progress, /gym/work

Goal: a person opens Mind Gym and, in one tap, does one short thing for today, then can see they are practising and getting somewhere. Today's page does that in part. Progress and My work store the right data but show it as text.

## What was wrong
- /gym had two solid-looking actions with equal weight: the daily session (solid green) and today's one exercise (outline). Their order made it unclear which to press first.
- The goal form opened by default for new people, so three questions sat in front of the first exercise.
- Practice showed as a sentence ("Days practised this week: 2."). There was no visible week.
- /gym/progress compared two periods only in words. The empty state had no button.
- /gym/work was already sound (empty state with an example, filters, delete-all with a typed confirm). It was checked, not changed.

## What changed
- Today: the one-thing "Start" is the only solid primary action. The daily brain session moved below the main block as a quieter row with an outline button. Same link, same heading.
- Today: the goal form starts closed for everyone. New people see a short optional line and "Choose my goals". Saving, skipping and changing work as before.
- Today: a 7-day strip (Mon to Sun, practised days ticked, with screen-reader text) under the practice sentence. The sentence now reads "You practised on N days this week."
- /gym/progress: each trend shows its last 4 weeks and the 4 before as a bar with the same words beside it. Bars only for right-or-wrong areas (Think, Maths, Memory). Ideas and Focus keep text.
- /gym/progress: the empty state uses the shared EmptyState with a real example and an "Open the Daily Mix" button. The page ends with "Do today's exercise".
- New pure helper `shareRight` in `progress/lib/results.ts`, with a test in `results.test.ts` (3 of 3 pass).
- New `journey/components/WeekStrip.tsx`.
- Specs updated to the new wording: `gym.spec.ts` (practice line; goal opener now waited for, since the form is closed), `gym-progress.spec.ts` (empty state title and button).
- "Adopted design" comments at the top of the Today and progress page components. My work is not marked, because it was not redesigned.

Unchanged: all routes, data formats, actions, delete flows, Portfolio, ProgressSummary, Show another, and the goal save logic.

## What I verified
- Type check: `npx tsc --noEmit -p .` from webui has no output (no errors anywhere) after my last webui edit.
- `node:test`: `results.test.ts` 3 of 3 pass.
- Screenshots on QA (account qa148) at 1366 and 390, light and dark, for Today, progress and My work. Empty and filled states of progress and Today. No sideways overflow on any shot.
- Filled data was written only to qa148's own folder (gym.attempts, gym.results, gym.practice). The results file was hidden once for the empty-state shot and restored (5 entries).
- Playwright on the three Mind Gym specs: all pass on a rerun. Some runs failed at sign-in (the page stayed on /login for 20 seconds); that is the known sign-in flake, and the accounts are active.

## What I did not verify
- Keyboard walk-through and a screen reader pass. Only the attributes were checked by reading the code.
- Contrast was not measured. White on the primary green (the week strip ticks, the Start button) is the same open point as in 001.
- My work in dark mode, and the filled-state exercise screens (/gym/x/...), which were not touched.
- A console warning "Can't perform a React state update on a component that hasn't mounted yet" appeared once on the progress page on desktop, not on the other loads. It is dev-only and I did not find its source.
- The QA server showed a build error from another agent's file (`features/settings/appearance.tsx`) for several minutes. It is not in my app and I did not touch it.

## Shared requests
None.

## Open decisions for the owner
- The goal form is now closed for new people. This is a product call: people who want goals first must tap once. Reopening it by default is a one-line change in `GoalFinder.tsx`.
- The daily brain session is now secondary. If you want it to be the main action, swap the two blocks in `gym/page.tsx`.

# 054 Figure drawing timer: /create/studio/figure-timer

Goal: a person does a fast gesture-drawing warm-up, sees that they are practising over time, and can start again without setup.

## What was wrong
- The saved history was loaded by the page but never shown. Nobody could see their practice.
- Setup showed only the radio rows and a Start button. The length of the session (poses x time) was not stated.
- The finished state was one line with no next step.
- Stop discarded the poses already drawn, so a stopped session counted for nothing.
- The empty state did not say what a first session would look like.

## What changed
- Setup: a plan line ("Plan: 5 poses × 1 min = 5 min"). Start drawing stays in place.
- Below Start: "This week: N sessions, M poses. All time: K sessions." Or an empty state with a real example (5 poses of 1 min). If saved results cannot be read, it says so.
- Stage: "Pose n of m" plus a progress strip (one segment per pose) and a thin time bar under the timer.
- Stop is now "Stop and save". It saves the poses started so far, and the card says "Stopped. Saved 2 of 5 poses."
- Finished card: "Done: 5 poses drawn." with Draw again (same settings) and Change settings.
- Pictures: shows how many are loaded (each pose uses the next one) and a Remove pictures button.
- Reference pictures, Pause/Resume, Next pose, Chime, the failed-save alert and all button and status texts are kept.
- New pure helpers in `lib/figure-session.ts` (`durationText`, `planText`, `figureSummary`), tested in `lib/figure-session.test.ts` (6 tests, all pass).
- Adopted design comment added to `components/FigureTimer.tsx`.
- Not built: keyboard shortcuts (Space, N, Esc). Considered, left out to keep the stage simple. Could be added next.

## Verified
- Type check: no errors in `gym/studio` or `create/studio/figure-timer`.
- `node:test` for `lib/figure-session.test.ts`: 6 of 6 pass.
- Screenshots (qa054) at 1366 and 390, light and dark: empty state, filled week summary, stage, stopped card, finished card. No sideways scrolling, no console errors.
- Playwright `create-studio-figure-timer.spec.ts`: 10 of 10 pass (the new "sessions summary" test passes on rerun, after fixing a locator).
- The spec still signs in as e2e074 (its existing account). QA screenshots and flows used qa054.

## Not verified
- Real pictures in the stage and a real microphone-free chime on device (audio is Web Audio; checked only that the page runs without errors).
- Screen reader walk-through and keyboard-only run of the stage.
- Long-running real timer on a phone that sleeps the screen.
- The older `figure-timer.test.ts` files do not load under plain jiti: one imports `@/` aliases and the other imports `auth-guard` (server-only). Known before this run; not touched.

## Behaviour change to know about
- Stop now saves a session (with the poses started). Before, a stopped session was not saved. Each saved figure session records correct = total = poses, as finished sessions already did, so the accuracy shown elsewhere is unchanged.

## Shared requests
None.

## Open decisions for the owner
- Should Stop save a session that was only started (1 pose, then Stop)? I kept it, because the drawing was done. Changing it means a minimum of 2 poses, a one-line change in `FigureTimer.tsx`.
- Keyboard shortcuts for the stage (Space, N, Esc): yes or no?

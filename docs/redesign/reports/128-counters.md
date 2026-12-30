# 128 Counter & Countdown (/tasks/counters)

Status: partial. Built and checked on QA; two spec tests could not be run because sign-in was blocked (see below).

## Goal
Someone counting toward a target (water, workouts) or timing a block of work wants to log a count or start a timer in one tap, see where they stand, and know that a timer is still running whichever tab they are on.

## Is it achieving it
Partly. Tap-to-log and the streak work. But a running timer was hidden whenever the Counter tab was open, the quick starts disappeared once the person had one item, the first screen was a form before any tap, and the save path could lose changes.

## What was wrong
- A running or finished countdown was invisible on the Counter tab; only a small tab label said "(1 running)".
- Quick starts only showed in the empty state. After the first item, starting a timer needed a three-field form.
- The title was a hand-built h1, not the shared PageHeader. Loading was plain text.
- Saves were not queued. Each change sent the whole counters document; two saves could finish out of order and the older one could overwrite newer counters. Seen in QA: after several counter adds and a pause, the counters were missing from the stored file while a later countdown save was kept.

## What changed
- New timers strip on the Counter tab (LiveTimersStrip): running, paused and finished countdowns, with the clock, Pause/Resume/Restart and "Open countdowns". Hidden when no timer is live.
- Quick starts stay on screen next to "New counter" / "New countdown" while their name is unused. Used names are hidden, so a tap never makes a duplicate. Empty-state examples are unchanged in wording.
- Title uses PageHeader (icon, h1, description). Loading uses LoadingState.
- useCounterStore: saves run one after another and each sends the latest data when it starts. Alerts are still announced after a timer save.
- Counter progress bar respects reduced motion.
- Pure logic in lib/quick-starts.ts (quick-starts.test.ts, 5 tests) and lib/live.ts (live.test.ts, 4 tests).
- Spec: tasks-counters.spec.ts gained one test for the strip.
- Adopted design comment added at the top of CounterCountdownPage.tsx.
- Nothing removed. Default tab is unchanged (opens on Countdown when a timer runs).

## What I verified
- Type check: `npx tsc --noEmit -p .` from webui, 0 errors across the project.
- node:test: quick-starts 5 pass, live 4 pass; existing counters 16, periods 19, timer 14 pass.
- Screenshots (QA account qa128, fake data): empty and filled states, light and dark, 1366 and 390 wide. No sideways overflow.
- Browser checks on qa128: pause and resume from the strip, quick add, custom counter, +1, count survives reload, a 1-second countdown finishes and shows "Restart" in the strip, Restart runs it again. Last full run: all pass except the quick-add check, which failed only because that counter already existed from an earlier run (the chip is correctly hidden then).
- Persistence probe: one counter add is saved to the stored file within 2 s.
- Spec run (QA server): tasks-counters 1 to 5 and the new strip test pass. tools-counter-countdown 1, 2, 3 and 5 pass. Not verified: tasks-counters "the countdown tab starts a countdown" and tools-counter-countdown "adding a counter through the old link". Both failed at sign-in (`/login` after POST 200), from the shared in-memory login limiter on the QA server, not from the page. The same flows passed in the browser checks above.

## What I did not verify
- Keyboard walk-through and screen reader on the strip (focus order and announcements are from code reading).
- Contrast was not measured. The brand green is used for the finished clock and the "Open countdowns" link is now foreground text. The finished clock uses text-primary, as CountdownCard already does.
- Real alert ringing and browser notifications; a timer finishing in a background tab.
- Layouts between 390 and 1366 (tablet).

## Known limits
- A save is async. A tap followed by a reload within about 1 to 2 s (dev server speed) can lose that last tap. A beforeunload flush would fix it; not added.
- `counter-storage.test.ts` fails under the plain jiti command with "Cannot find module '@/features/user-data/lib/user-data-store'" (the @ alias is not resolved). I did not touch that file; it is pre-existing.
- Not my work, seen during QA: the desktop console logged `RemindersPage.tsx: Export timesStillToday doesn't exist in target module` (another agent's work in progress).

## Shared requests
None from this task.

## Open decisions for the owner
- Should a finished timer stay in the strip until someone restarts it (current), or clear itself after a while?
- Primary green contrast, as in report 001. Not changed here.
- Keep "opens on Countdown when a timer runs" as the default, or always open on Counter now that the strip shows timers?

## Re-run (paused, 2026-12-30)
Status: done for specs. Resumed after the owner's go-ahead; re-ran with the shared chat fix (see 154).
- Re-run again after the fix: tasks-counters 7 of 7, tools-counter-countdown 5 of 5 (qa128, one worker).
- Spec accounts `e2e296` and `e2e339` are not on QA. Both specs now sign in as `qa128`.
- tasks-counters: 7 of 7 pass, including the countdown test that was unverified.
- tools-counter-countdown: 5 of 5 pass, including the old-link add that was unverified.
- No app code changed. Not re-run: node:test, type check, screenshots, keyboard and screen reader.

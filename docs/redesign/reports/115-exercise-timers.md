# 115 Exercise Timers (/personal/body/timer)

Status: done, with the gaps listed under "Not verified".

## Goal
Someone about to exercise wants to pick a routine, start it, keep going until it is done, and log the movement. The page should make the next move and the progress obvious, and keep the phone awake while it runs.

## Is it achieving it
Partly. The timer itself worked: clear clock, start, pause, reset, sound. But the routine list was a flat row of chips with no sense of what each routine contains. The next move only showed during rest. The screen could sleep mid-workout. The save action was hidden until the timer ended, and while saving the button gave no sign it was working.

## What changed
- Desktop: routines sit in a side column, each with a one-line summary ("7 rounds · about 5 min"). Phones keep wrapped buttons, without the summary.
- Next move shows during work and rest. It is hidden when it would just repeat the current move (the "Rounds" routine).
- A row of round dots: done, current, upcoming. Shown for routines up to 12 rounds; the "Round X of Y" text carries the same information for longer ones.
- "Moves in this routine" is a collapsed list with the current move marked "now".
- The screen stays on while the timer runs (Wake Lock API, where the browser allows). Re-requested when the tab comes back. No dependency.
- Saving shows "Saving…" while it runs, and after success offers "Open Body".
- Adopted design comment added at the top of `IntervalTimer`.
- New pure helpers in `features/body/lib/timer-view.ts` (move for a round, round states, routine summary), tested in `timer-view.test.ts`.
- New hook `features/body/hooks/use-keep-awake.ts`.
- Spec `personal-body-timer.spec.ts`: status lookups now scoped to the timer region (the Next.js dev "Rendering..." badge also has role status and broke the old lookups), plus one new test for the next move, the routine list and the rest phase.

Unchanged: presets, the save action and its data, the route, the `?preset=` link from Body, the sound toggle, the stored data.

Not removed or merged anything.

## What I verified
- `timer-view.test.ts` 6 of 6 pass. Existing `timer-presets.test.ts` (4) and `presets.test.ts` (3) still pass.
- `tsc --noEmit` on webui: 0 errors at the time of the final run.
- Screenshots at 1366 and 390, light and dark: start state, running, rest, finished, saved, routine list open. No sideways scrolling. Console errors: none.
- Playwright `personal-body-timer.spec.ts` on the QA server: 8 of 8 pass.

## Not verified
- Wake Lock on a real phone or a browser that refuses it. Headless Chromium only; the note under the controls only appears while running.
- Save error state: the QA server saved successfully, so I did not see the failure message on screen.
- Keyboard walk-through and screen reader reading of the round dots and status line.
- Sound (not heard here).
- Contrast of the white text on the green active button. This is the same open point as in 001-foundation, and the summary line on the active routine uses the same colour.

## Shared requests
None.

## Open decision for the owner
Should a finished routine save automatically, or keep the one-tap save? I kept the one-tap save: it asks rather than writing to the Body log without the person seeing it.

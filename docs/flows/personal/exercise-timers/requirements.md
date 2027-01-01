# Exercise timers: requirements

## Functional

- **TIMER-FR-01 (Built).** Six ready-made routines can be chosen, and the choice is locked while the timer runs.
  - Acceptance: choose "Walk and run, beginner". While running, the routine buttons are disabled and "Reset the timer to choose another routine." shows.
  - Source: `webui/src/features/body/lib/presets.ts` (PRESETS); `IntervalTimer.tsx` (disabled while running).
- **TIMER-FR-02 (Built).** The timer runs work and rest phases for each round, with Start, Pause, Resume, and Reset.
  - Acceptance: start "Rounds, 3 × 2 minutes". The clock shows 2:00 for work, then 1:00 for rest, for three rounds. Pause stops the clock; Resume continues it.
  - Source: `IntervalTimer.tsx`; `webui/src/features/practice/practice-log/lib/timer.ts`.
- **TIMER-FR-03 (Built).** A tone sounds at each change between work and rest, and the sound can be switched off.
  - Acceptance: with sound on, a tone sounds at each change. The switch reads "Turn sound off" and silences tones.
  - Source: `IntervalTimer.tsx` (beep, sound state).
- **TIMER-FR-04 (Built).** The current move for each work round is shown, with "Next:" when another move follows.
  - Acceptance: in "Stretch, about 5 minutes", round 1 shows "Neck, gentle side to side".
  - Source: `webui/src/features/body/lib/timer-view.ts` (moveForRound); `IntervalTimer.tsx`.
- **TIMER-FR-05 (Built).** The save step appears when the routine is finished, or when paused for at least 60 seconds.
  - Acceptance: pause after 60 seconds. "Save {n} min to my log" appears. Pause after 30 seconds: it does not appear.
  - Source: `IntervalTimer.tsx` (the condition on finished or paused).
- **TIMER-FR-06 (Built).** Saved minutes are added to the movement record, the recovery log's training minutes for the day, and the activity log.
  - Acceptance: save 12 minutes. The success line "Added to your movement and today's body log." appears. The recovery log for the day shows 12 training minutes.
  - Source: `webui/src/features/body/actions.ts` (addMoveAction); `webui/src/features/body/lib/store.ts` (addTrainingMinutes).
- **TIMER-FR-07 (Built).** A save dated after tomorrow is refused.
  - Acceptance: a browser date two days ahead is refused with "You cannot log a day that has not happened yet.".
  - Source: `actions.ts` (addMoveAction, FUTURE).
- **TIMER-FR-08 (Built).** The screen opens the routine named in the address, and the first routine when the name is unknown.
  - Acceptance: open `/personal/body/timer?preset=strength`. "Strength circuit, 2 rounds" is selected. Open it with an unknown name: "Stretch, about 5 minutes" is selected.
  - Source: `webui/src/app/(authenticated)/personal/body/timer/page.tsx`; `IntervalTimer.tsx` (initialId).
- **TIMER-FR-09 (Built).** The screen stays on while the timer runs, where the browser supports it.
  - Acceptance: on a browser with wake-lock support, the lock is requested on Start and released on Pause.
  - Source: `webui/src/features/body/hooks/use-keep-awake.ts`. Not run in a browser.
- **TIMER-FR-10 (Partial).** Each routine's label states its round count, and the timer uses the same number.
  - Acceptance: "Strength circuit, 2 rounds" runs 2 rounds. Today it runs 10 rounds (the routine summary shows "10 rounds").
  - Source: `presets.ts` (strength entry, rounds 10; label "Strength circuit, 2 rounds").

## Non-functional

- **TIMER-NF-01 Accessibility (Built).** The status line is a live region. Routine buttons have labels and pressed states. The sound switch has a label.
  - Source: `IntervalTimer.tsx`.
- **TIMER-NF-02 Reduced motion (Built).** The disclosure arrow's rotation is switched off when reduced motion is set.
  - Source: `IntervalTimer.tsx` (motion-reduce class).
- **TIMER-NF-03 Privacy (Built).** No movement data is sent to an AI model.
  - Source: `webui/src/features/body/actions.ts` (file comment).

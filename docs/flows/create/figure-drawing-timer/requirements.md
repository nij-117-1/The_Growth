# Figure drawing timer: requirements

Status meanings: **Built** (the code does it), **Partial** (some of it), **Not built**, **Unknown** (not settled by reading the code). Each check was judged by reading the code; none was run in a browser.

## Functional requirements

1. **FIGURE-DRAWING-TIMER-FR-01: Plan choice.** Status: Built.
   - The person chooses the time per pose (30 sec, 1 min, 2 min, 5 min) and the number of poses (5, 10, 20), and sees the plan sentence.
   - Acceptance: choosing "2 min" and "10" shows "Plan: 10 poses × 2 min = 20 min".
   - Source: `webui/src/features/gym/studio/components/FigureTimer.tsx` (`TIMES`, `COUNTS`); `webui/src/features/gym/studio/lib/figure-session.ts` (`planText`, `durationText`).

2. **FIGURE-DRAWING-TIMER-FR-02: Automatic advance.** Status: Built.
   - When the clock reaches zero, the next pose appears with a full clock; on the last pose, the session finishes.
   - Acceptance: with 30 sec and 2 poses, the second pose appears after 30 seconds, and the finished card appears after the second pose ends.
   - Source: `FigureTimer.tsx` (`advance`, interval in the effect).

3. **FIGURE-DRAWING-TIMER-FR-03: Next pose.** Status: Built.
   - "Next pose" moves on at once and restarts the clock.
   - Acceptance: press "Next pose" on pose 1 of 5; the status reads "Pose 2 of 5" and the clock shows the full time.
   - Source: `FigureTimer.tsx` (button "Next pose").

4. **FIGURE-DRAWING-TIMER-FR-04: Pause and resume.** Status: Built.
   - "Pause" stops the clock and shows "(paused)"; "Resume" restarts it from the time left.
   - Acceptance: pause with 20 seconds left, wait, resume; the clock continues from 20 seconds.
   - Source: `FigureTimer.tsx` (Pause/Resume button, `deadline` ref).

5. **FIGURE-DRAWING-TIMER-FR-05: Stop and save.** Status: Built.
   - "Stop and save" ends the session and saves the poses started. The finished card says "Stopped. Saved N of M poses."
   - Acceptance: stop on pose 3 of 5; one result is saved with correct 3 and total 3.
   - Source: `FigureTimer.tsx` (`stop`); `webui/src/features/gym/studio/actions.ts` (`logStudioAction`).

6. **FIGURE-DRAWING-TIMER-FR-06: Full session saved.** Status: Built.
   - A session that reaches the last pose saves the total, for example 5 of 5, and the card says "Done: 5 poses drawn."
   - Acceptance: finish a 5-pose session; one result is saved with correct 5 and total 5.
   - Source: `FigureTimer.tsx` (`advance`).

7. **FIGURE-DRAWING-TIMER-FR-07: Own pictures.** Status: Built.
   - The person may choose several images; pose n shows picture ((n − 1) modulo the count). Without pictures, a stick figure is drawn.
   - Acceptance: choose 2 pictures; pose 3 shows picture 1 again.
   - Source: `FigureTimer.tsx` (file input, `images[(session.number - 1) % images.length]`).

8. **FIGURE-DRAWING-TIMER-FR-08: Pictures stay on the device.** Status: Built.
   - Chosen pictures are not uploaded or saved; they are held in memory and released when replaced or when the page is left.
   - Acceptance: choose a picture; the network request list shows no upload, and the help line reads "They stay on this device. Without pictures you get stick-figure poses."
   - Source: `FigureTimer.tsx` (`URL.createObjectURL`, effect cleanup). The network check was not run.

9. **FIGURE-DRAWING-TIMER-FR-09: Chime.** Status: Built.
   - "Chime" turns the tone on or off; the tone plays at the start, at each change of pose, and at the end.
   - Acceptance: with Chime off, no tone plays when a pose changes.
   - Source: `FigureTimer.tsx` (`chime`, `sound` state); `webui/src/features/gym/studio/components/audio.ts`.

10. **FIGURE-DRAWING-TIMER-FR-10: Sessions summary.** Status: Built.
    - The sessions card shows this week (last 7 days) and all-time counts of sessions and poses, or the empty example.
    - Acceptance: after one 5-pose session today, the card reads "This week: 1 sessions, 5 poses." (the code does not change "sessions" to "session" for one; see Open questions).
    - Source: `webui/src/features/gym/studio/lib/figure-session.ts` (`figureSummary`).

11. **FIGURE-DRAWING-TIMER-FR-11: Save failure is shown and the drill continues.** Status: Built.
    - If the save fails, the alert "That session was not saved. You can keep practising." appears and the person can draw again.
    - Acceptance: with the save action returning an error, the alert shows and "Draw again" still starts a session.
    - Source: `webui/src/features/gym/studio/components/results.tsx` (`useResults`, which sets the failed flag); `FigureTimer.tsx` (alert line).

12. **FIGURE-DRAWING-TIMER-FR-12: Unreadable history does not block drawing.** Status: Built.
    - If the earlier results cannot be read, the page says "Your earlier sessions could not be loaded. You can still draw." and the tool still works.
    - Acceptance: with the practice-log file unreadable, the page still shows Start drawing.
    - Source: `webui/src/features/gym/studio/data.ts` (`readStudioResults` returns `rows: null` on error); `FigureTimer.tsx`.

13. **FIGURE-DRAWING-TIMER-FR-13: Timer keeps time in a hidden tab.** Status: Unknown.
    - The clock compares the time with a stored end time, so it should catch up after the tab is shown again. Whether the person sees the right pose count after a long hidden period was not tested.
    - Acceptance: start a 1-minute pose, switch tabs for 2 minutes, come back; the pose has advanced.
    - Source: `FigureTimer.tsx` (`deadline` ref, `Date.now()`).

## Non-functional requirements

- **Accessibility**: the timer has the timer role and the label "Time left"; the progress strip names each pose; the stick figure and the reference picture have labels; the time bar's motion is switched off for reduced motion. Source: `FigureTimer.tsx`.
- **Language**: interface text is English, written in the code. Source: `FigureTimer.tsx`, `page.tsx`.
- **Retention**: the practice log keeps its newest 5,000 entries; the activity log keeps its newest 50,000. Source: `webui/src/features/gym/practice/lib/log.ts` (`LOG_LIMIT`); `webui/src/features/activity-log/lib/entries.ts` (`LOG_LIMIT`).
- **Privacy**: the saved result is personal data linked to the signed-in person; pictures are not stored. Source: `actions.ts`, `FigureTimer.tsx`. eu-compliance-review applies.
- **Performance**: the countdown checks four times a second. No network call runs during a session. Source: `FigureTimer.tsx`.

## Open questions about requirements

- Sentence agreement: the sessions summary uses "sessions" and "poses" for any count, so "1 sessions" can appear (FIGURE-DRAWING-TIMER-FR-10).
- Touch target heights on phones were not measured (see `design.md`).

# Figure drawing timer: flow

## Steps

1. **Open the tool.** Route `/create/studio/figure-timer`. The server page reads the person's studio results, then shows the setup form. See Page 1.
2. **Choose the time for each pose.** Control "Time for each pose": 30 sec, 1 min, 2 min, 5 min. Default is 1 min. The plan sentence under the controls updates at once.
3. **Choose the number of poses.** Control "Number of poses": 5, 10, 20. Default is 5.
4. **Optional: add reference pictures.** The file control "Use your own pictures (optional)" accepts several image files.
   - Branch: no pictures chosen, so each pose is a random stick figure.
   - Branch: pictures chosen, so pose 1 uses the first picture, pose 2 the second, and so on, starting again at the first after the last one.
   - Branch: "Remove pictures" clears the chosen pictures and returns to stick figures.
5. **Start.** Press "Start drawing". If the chime is on, a short tone plays and pose 1 appears with the full time on the clock.
6. **Draw each pose.** The clock counts down. The app checks the time about four times a second.
   - When the clock reaches 0:00, the app chimes and moves to the next pose. On the last pose, this ends the session (step 8).
   - "Next pose" moves on at once. The clock restarts at the full time for the new pose.
   - "Pause" stops the clock and shows "(paused)" after the pose count. "Resume" starts it again from the time left.
   - "Chime" turns the tone on or off. It does not change the timing.
7. **Stop early (optional).** "Stop and save" ends the session at the current pose. Branch: the poses started so far are saved (step 8, stopped).
8. **Finish and save.** The session ends, the result is shown at once, and the save runs in the background.
   - Finished all poses: the saved result is the total number of poses, for example 5 of 5.
   - Stopped early: the saved result is the number of poses started, for example 3 of 3. The planned total is not saved.
   - Save failed: the finished card still shows, and the alert appears (see Page 1, error state).
9. **Next action.** "Draw again" starts a new session with the same settings. "Change settings" closes the finished card and returns to the setup form with the same settings.

## Page 1: Figure drawing timer

**Identity**

- **Route**: `/create/studio/figure-timer`.
- **Source file**: `webui/src/app/(authenticated)/create/studio/figure-timer/page.tsx` (server component). The timer is in `webui/src/features/gym/studio/components/FigureTimer.tsx` (client component).
- **Route group folder**: `(authenticated)`. Its URL is `/create/studio/figure-timer`, without the group.
- **Page title**: "Figure drawing timer | Studio" (`metadata.title` in `page.tsx`).

**Purpose**

- Let the person practise drawing whole figures against a timer, and keep a record of the sessions.

**Layout regions**

1. Back link: "← Drawing and art".
2. Heading and blurb.
3. Setup: time choice, number choice, plan sentence, picture control, Start button.
4. Sessions card: this week and all time, or the empty message.
5. Hint line (shown from the small breakpoint up).
6. Save-failure alert, when it applies.

During a session, the same page shows these regions instead of the setup:

1. Status line: "Pose N of M", with " (paused)" when paused.
2. Timer: the time left, in m:ss.
3. Progress strip with one segment per pose.
4. Time bar under the progress strip.
5. Reference area: the chosen picture, or the stick figure.
6. Controls row: Pause or Resume, Next pose, Stop and save, Chime.

**On-screen text**

Setup view, grouped by region:

- Heading and blurb (`ToolFrame` in `page.tsx`):
  - "Figure drawing timer"
  - "Draw the whole pose fast. Big lines first, details later."
  - "← Drawing and art"
- Controls (`FigureTimer.tsx`):
  - "Time for each pose" with options "30 sec", "1 min", "2 min", "5 min" (the `TIMES` constant).
  - "Number of poses" with options "5", "10", "20" (the `COUNTS` constant).
  - "Plan: " followed by the plan sentence, for example "Plan: 5 poses × 1 min = 5 min" (`planText` in `figure-session.ts`).
  - "Use your own pictures (optional)" with the help line "They stay on this device. Without pictures you get stick-figure poses."
  - After pictures are chosen: "N picture" or "N pictures" then " loaded. Each pose uses the next one.", and the button "Remove pictures".
  - "Start drawing" (button, with a play icon).
- Sessions card (`FigureTimer.tsx`, section "Your sessions"):
  - "No sessions yet" (empty title) and "Your first warm-up will show here. Try 5 poses of 1 min: about 5 minutes." (empty text).
  - "This week: N sessions, M poses." and "All time: N sessions."
- Hint (`FigureTimer.tsx`, hidden below the small breakpoint): "Stop saves the poses you started. A finished session counts every pose."

Session view:

- Status: "Pose N of M", and " (paused)" when paused.
- Timer label: "Time left" (the timer element's accessible name).
- Controls: "Pause" or "Resume", "Next pose", "Stop and save", "Chime".
- Stick figure label (for screen readers): "Stick figure pose to draw".
- Reference picture label: "Your reference picture".
- Progress label: "Session progress". Each segment has hidden text "Pose N: drawn", "Pose N: on screen", or "Pose N: to come".

Finished card (`FigureTimer.tsx`, role status):

- "Stopped. Saved N of M poses." (after Stop and save), or "Done: N poses drawn." (all poses finished).
- "Circle the line you like best, then go again."
- "Draw again" and "Change settings".

Alerts:

- "That session was not saved. You can keep practising." (save failed, `role="alert"`).
- "Your earlier sessions could not be loaded. You can still draw." (history could not be read).

**States**

- **Empty**: no saved sessions. The card "No sessions yet" shows the example "Try 5 poses of 1 min: about 5 minutes." The setup and Start button still work.
- **Loading**: there is no separate loading screen in the code. The server page waits for the history read before it draws the page. Folder `webui/src/app/(authenticated)/create/studio/figure-timer/` has no loading file.
- **Error (history)**: "Your earlier sessions could not be loaded. You can still draw." The tool still works.
- **Error (save)**: the finished card shows; the alert "That session was not saved. You can keep practising." appears. The alert clears only when a later save succeeds. The session is not retried, and it is not kept after the person leaves the page.
- **In progress**: timer, pose count, progress strip, and controls update every quarter second while running.
- **Success**: the finished card with the result line and the next actions "Draw again" and "Change settings".

**Actions**

- **Start drawing**: starts pose 1 at once. No confirmation. Saves nothing by itself.
- **Pause / Resume**: stops or restarts the clock. No confirmation. Nothing saved.
- **Next pose**: moves to the next pose, or ends the session after the last one (and saves the full total). No confirmation. This is not destructive.
- **Stop and save**: ends the session and saves the poses started so far. No confirmation, because it saves the work rather than removing it.
- **Chime**: toggles the tone on or off. Shows its state with a pressed flag.
- **Use your own pictures (optional)**: chooses image files. Nothing is uploaded.
- **Remove pictures**: clears the chosen pictures from memory. No confirmation.
- **Draw again**: starts a new session with the same settings.
- **Change settings**: returns to the setup form.
- **← Drawing and art**: goes to `/create/studio/art`. Leaving during a session drops that session without saving.

**Data on this page**

- The saved result and the activity entry are described in `data.md`. This page writes one practice-log entry and one activity-log entry per finished session.

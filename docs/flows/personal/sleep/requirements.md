# Sleep: requirements

## Functional

- **SLEEP-FR-01 (Built).** Log a night with "Morning of", "Went to bed", "Woke up", and an optional feel score from 1 to 5. Hours are shown to the nearest quarter hour.
  - Acceptance: bed 23:00 and wake 06:30 show "7.5 hours." before saving.
  - Source: `webui/src/features/body/components/SleepCoach.tsx`; `webui/src/features/body/lib/body.ts` (sleepHours); `webui/src/features/body/types.ts` (SleepSchema).
- **SLEEP-FR-02 (Built).** Saving a night for a date that already has one replaces it.
  - Acceptance: save two nights on the same date. One remains, with the latest times. The notice "A night is already logged for … Saving replaces it." appears before the second save.
  - Source: `SleepCoach.tsx`; `body.ts` (upsertByDate).
- **SLEEP-FR-03 (Built).** A night cannot be saved for a date after today on the device.
  - Acceptance: pick tomorrow's date and save. The message "You cannot log a day that has not happened yet." appears.
  - Source: `webui/src/features/body/actions.ts` (saveNightAction); `webui/src/features/device-day/server.ts`.
- **SLEEP-FR-04 (Built).** Identical bed and wake times are refused.
  - Acceptance: set both to 22:30 and save. The line "Bed and wake times are the same. Check them." appears and nothing is saved.
  - Source: `SleepCoach.tsx` (submit).
- **SLEEP-FR-05 (Built).** The form starts from the usual bed and wake times of the last seven nights, or from 22:30 and 06:30 when there are none.
  - Acceptance: with nights logged, the bed and wake fields show the median of the last seven nights.
  - Source: `webui/src/features/body/lib/sleep-view.ts` (usualTimes); `SleepCoach.tsx` (startTimes).
- **SLEEP-FR-06 (Built).** The last 28 mornings appear as bars with a goal line, and the last four weeks show average hours and bedtime spread.
  - Acceptance: log three nights. Three bars are filled, the rest show as no night. The four weekly rows appear oldest first.
  - Source: `SleepStrip.tsx`; `body.ts` (sleepTrend); `sleep-view.ts` (nightBars).
- **SLEEP-FR-07 (Built).** A warning shows when this week's average is under the goal.
  - Acceptance: with this week's average at 6 hours for an adult, the line "This week is under 7 hours on average. …" appears.
  - Source: `SleepCoach.tsx`.
- **SLEEP-FR-08 (Built).** A target bedtime can be saved or removed. When set, the wind-down start is shown 30 minutes earlier and a calendar reminder can be downloaded.
  - Acceptance: set 23:00. The line "Start about 30 minutes before 23:00." and the button "Calendar reminder at 22:30" appear.
  - Source: `SleepCoach.tsx` (windDownTime, the reminder button); `webui/src/features/tools/reminders/lib/calendar.ts` (calendar events; file format not read).
- **SLEEP-FR-09 (Built).** Tonight's wind-down has five steps that can be ticked, saved per day, and shown as "{n} of 5 done".
  - Acceptance: tick two steps. The count reads "2 of 5 done". After reload the ticks are still there.
  - Source: `SleepCoach.tsx` (tickStep); `actions.ts` (setWindDownAction); `sleep-view.ts` (setTick).
- **SLEEP-FR-10 (Built).** One five-night experiment at a time, chosen from four, with a "done tonight" toggle and a before and after average.
  - Acceptance: start "No phone in bed". The count reads "0 of 5 nights, since {date}.". Press "I did it tonight". The count reads "1 of 5 nights". Ending it asks for a second tap.
  - Source: `actions.ts` (startExperimentAction, toggleExperimentAction); `SleepCoach.tsx`.
- **SLEEP-FR-11 (Built).** A night can be deleted with two taps; its copied hours are removed from the recovery log.
  - Acceptance: delete a night. Its date no longer appears in the recovery log's sleep hours.
  - Source: `SleepCoach.tsx` (TwoTap); `actions.ts` (deleteNightAction); `body/lib/store.ts` (clearDaySleep).
- **SLEEP-FR-12 (Built).** A failed save is shown as an error and the typed values are kept.
  - Acceptance: make the server action fail. The alert "That could not be saved. Please try again." appears and the fields keep their values.
  - Source: `SleepCoach.tsx` (run); `actions.ts` (change).

## Non-functional

- **SLEEP-NF-01 Accessibility (Built).** Bars have a text list and a label; the checklist is a labelled group; the hours line is a live region; the error line is an alert.
  - Source: `SleepStrip.tsx`; `SleepCoach.tsx`.
- **SLEEP-NF-02 Touch targets (Built).** Buttons and fields on phones are at least 44 pixels tall, and the personal area raises targets between the medium and large breakpoints.
  - Source: `SleepCoach.tsx` (min-h-11 classes); `webui/src/app/(authenticated)/personal/layout.tsx`.
- **SLEEP-NF-03 Privacy (Built).** No night or note is sent to an AI model.
  - Source: `webui/src/features/body/actions.ts` (file comment).

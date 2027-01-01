# Body and recovery: requirements

## Functional

- **RECOV-FR-01 (Built).** Log a day: sleep hours, energy, soreness, stress (each 1 to 5, optional), pain (yes or no), and, in the optional section, training minutes, effort (1 to 10), and a note up to 500 characters.
  - Acceptance: fill energy 4 and press "Save today". The save message "Saved. A normal day. …" appears and the entry is listed.
  - Source: `webui/src/features/path/recovery/components/LogForm.tsx`; `lib/recovery.ts` (DayLogSchema, NOTE_MAX).
- **RECOV-FR-02 (Built).** The guide for today follows the readiness rule: pain means rest; three or more warnings mean rest; one or two mean easy; no warnings mean normal; no answers mean no advice.
  - Acceptance: pain "Yes" shows "Rest if you can". Sleep 5 hours with energy 2 and stress 4 (three warnings) shows "Rest if you can". Sleep 7 with energy 3 shows "A normal day".
  - Source: `webui/src/features/path/lib/readiness.ts`; `Overview.tsx` (ADVICE).
- **RECOV-FR-03 (Built).** A preview of today's guide shows as the person types, labelled "Preview from your answers. Not saved yet.".
  - Acceptance: type sleep 5 without saving. The preview line and the guide update before any save.
  - Source: `RecoveryApp.tsx` (draft, preview); `Overview.tsx` (preview line).
- **RECOV-FR-04 (Built).** A day can be edited. Future days are refused, and days more than two years back are refused.
  - Acceptance: a date tomorrow is refused with "You cannot log a day that has not happened yet."; a date 800 days back is refused with "That day is more than two years ago.".
  - Source: `webui/src/features/path/recovery/actions.ts`; `lib/recovery.ts` (dateProblem).
- **RECOV-FR-05 (Built).** The last seven days are listed, each with its answers and load, and the weekly load is shown as four totals. A warning shows when the last seven days are well above the three weeks before.
  - Acceptance: log 60 minutes at effort 5 today. "Load 300" shows for today and the "Last 7 days" total is 300.
  - Source: `Overview.tsx` (WeekGlance, WeeklyLoad); `lib/recovery.ts` (week, weeklyLoads, bigJump).
- **RECOV-FR-06 (Built).** Care prompts appear when pain was noted within the last seven days, or when energy was 2 or lower on five or more of the last 14 days.
  - Acceptance: log pain "Yes" today. "You noted pain this week. …" appears in the care box.
  - Source: `lib/recovery.ts` (careReasons); `Overview.tsx`.
- **RECOV-FR-07 (Built).** Entries can be edited, deleted one at a time with two taps, or deleted all with two taps.
  - Acceptance: press "Edit" on an entry; the form loads it. Press "Delete", then "Tap again to delete {date}" within five seconds; the entry is removed.
  - Source: `History.tsx`; `actions.ts` (deleteDayLogAction, deleteAllDayLogsAction).
- **RECOV-FR-08 (Built).** The entries can be downloaded as a spreadsheet file.
  - Acceptance: press "Download (spreadsheet file)". A file named "body-log-{today}.csv" downloads with the header row "date,sleep_hours,soreness_1_to_5,energy_1_to_5,stress_1_to_5,session_minutes,effort_1_to_10,pain,note".
  - Source: `History.tsx` (download); `lib/recovery.ts` (toCsv).
- **RECOV-FR-09 (Built).** After saving today, a link "Open Today" goes to My Path's Today page.
  - Acceptance: save today. The link "Open Today" appears under the save message and goes to `/path`.
  - Source: `RecoveryApp.tsx` (save, message link).
- **RECOV-FR-10 (Built).** Sleep and training entered on other Body screens appear in this log for the matching day.
  - Acceptance: save a night of 7.5 hours on the sleep screen. The day in this log shows "Sleep 7.5 h".
  - Source: `webui/src/features/body/lib/store.ts` (patchDayLog); `webui/src/features/body/actions.ts`.
- **RECOV-FR-11 (Built).** The log keeps two years of days.
  - Acceptance: an entry older than 730 days is not listed after the next save.
  - Source: `lib/recovery.ts` (KEEP_DAYS, saveLog).
- **RECOV-FR-12 (Built).** The page makes no AI model call.
  - Acceptance: loading, saving, and deleting make no request to an AI service.
  - Source: `webui/src/features/path/recovery/actions.ts` (file comment).

## Non-functional

- **RECOV-NF-01 Accessibility (Built).** Scales are radio controls with a focus ring; the guide and messages are status or alert regions; each clear and edit control has a label.
  - Source: `LogForm.tsx`; `RecoveryApp.tsx`; `History.tsx`.
- **RECOV-NF-02 Retention (Built).** Entries are kept for up to two years, and the privacy text says so.
  - Source: `lib/recovery.ts` (KEEP_DAYS); `History.tsx` (privacy text).
- **RECOV-NF-03 Privacy (Built).** The privacy text states the log is health information, is not sent to any AI, and may be accessed by people who run the server.
  - Source: `History.tsx`.
- **RECOV-NF-04 Error handling (Partial).** The page comment says a failed read shows an error screen; no error screen exists in the My Path folder, so the signed-in area's generic error screen is used.
  - Source: `webui/src/app/(authenticated)/path/recovery/page.tsx` (comment); `webui/src/app/(authenticated)/error.tsx`.

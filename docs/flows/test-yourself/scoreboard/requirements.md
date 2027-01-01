# Scoreboard: requirements

Status meanings: **Built** (the code does it, read in source); **Partial**; **Not built**; **Unknown** (the code does not settle it). Nothing was run in a browser.

## Functional requirements

- **SCOREBOARD-FR-01** (Built): The person can track up to 20 measures on the active path.
  - Acceptance: adding a 21st measure on one path shows "You can have up to 20 measures on one path."
  - Source: `webui/src/features/path/scores/actions.ts` (`saveMetricAction`); `SCORE_LIMITS.metrics` in `scores/lib/values.ts`.
- **SCOREBOARD-FR-02** (Built): A measure name is required and must be unique on the path (case-insensitive).
  - Acceptance: an empty name shows "Give the measure a name."; a duplicate shows "You already have a measure called “[name]”.".
  - Source: `actions.ts` (`metricSchema`, the duplicate check); `MeasureForm.tsx`.
- **SCOREBOARD-FR-03** (Built): Starter measures can be added with one tap, with a suggested unit and direction.
  - Acceptance: on a sport path, tapping "Race time" creates a measure with unit "s", direction lower-is-better, and it disappears from the starter list.
  - Source: `scores/lib/values.ts` (`STARTERS`); `Scoreboard.tsx` (`Starters`).
- **SCOREBOARD-FR-04** (Built): A result is a number in the measure's unit, with a date that is not in the future.
  - Acceptance: "Type a result first." for an empty value; "Pick a date that is today or earlier." for a future date; the value is stored in seconds for a time.
  - Source: `ResultForm.tsx`; `actions.ts` (`saveScoreAction`, `isValidDay`); `values.ts` (`parseValue`).
- **SCOREBOARD-FR-05** (Built): A new personal best is announced.
  - Acceptance: a result that beats every earlier result shows "Saved. That is your new personal best."; otherwise "Saved.".
  - Source: `ResultForm.tsx`; `actions.ts` (`newBest` from `beats`).
- **SCOREBOARD-FR-06** (Built): The board shows personal best, latest, and the change since the last result, with "better" or "worse" in words.
  - Acceptance: with two results, "Since last time" shows the signed change, and the detail says "Better than last time" or "Worse than last time" (or "No change since last time").
  - Source: `Scoreboard.tsx` (`Stats`, `lastTimeDetail`); `scores/lib/compare.ts` (`describeChange`); `scores/lib/stats.ts` (`summarize`, `beats`).
- **SCOREBOARD-FR-07** (Built): Progress to the target is shown as a percentage of the way from the first result.
  - Acceptance: with a target and at least two results, the progress bar shows "N% of the way from your first result to your target"; "Target reached" appears when met.
  - Source: `Scoreboard.tsx`; `stats.ts` (`progressToTarget`).
- **SCOREBOARD-FR-08** (Built): Results can be edited and deleted; deletion needs two taps.
  - Acceptance: "Edit" opens the result form with the row's values; "Delete" shows "Tap again to delete …" on the first tap and removes the result on the second.
  - Source: `History.tsx`; `ConfirmDelete.tsx` (`CONFIRM_MS = 5000`); `actions.ts` (`deleteScoreAction`).
- **SCOREBOARD-FR-09** (Built): A measure can be renamed, its direction and target changed; its unit cannot be changed.
  - Acceptance: the form for an existing measure shows its unit as fixed; saving keeps the old unit.
  - Source: `actions.ts` (`fixedUnit`); `MeasureForm.tsx`.
- **SCOREBOARD-FR-10** (Built): Deleting a measure removes its results and their activity entries, with two taps.
  - Acceptance: "Tap again to delete “[name]” and its N results" is shown on the first tap; the second removes the measure, its results and the matching activity entries.
  - Source: `Scoreboard.tsx` (`ConfirmDelete`); `actions.ts` (`deleteMetricAction`, `removeActivity`).
- **SCOREBOARD-FR-11** (Built): Each saved result is recorded in the activity log.
  - Acceptance: after saving a result, an activity entry labelled "Scoreboard result" exists for the result's date.
  - Source: `actions.ts` (`saveScoreAction`, `recordActivity`).
- **SCOREBOARD-FR-12** (Built): All results can be downloaded as CSV.
  - Acceptance: "Download all results (CSV)" saves `scoreboard-[date].csv` with the header "Measure,Date,Result,Number,Unit,Note" and a byte order mark.
  - Source: `Scoreboard.tsx` (`download`); `scores/lib/csv.ts`.
- **SCOREBOARD-FR-13** (Built): With no active path, the page explains what to do and offers "Make my path".
  - Acceptance: the heading "First, choose where you are heading" and the button "Make my path" (link to `/path/map`) show.
  - Source: `webui/src/app/(authenticated)/test-yourself/scores/page.tsx`.
- **SCOREBOARD-FR-14** (Built): A failed load shows a retry, and the results are not changed.
  - Acceptance: the error screen shows "Your scoreboard could not be loaded" and "Try again".
  - Source: `scores/error.tsx`.
- **SCOREBOARD-FR-15** (Built): The pack's safety line is shown on the board.
  - Acceptance: the line for the path's pack appears at the bottom of the board (for example, the sport pack's "This does not replace a doctor. Stop if something hurts, and get pain or injuries checked.").
  - Source: `webui/src/app/(authenticated)/test-yourself/scores/page.tsx`; `webui/src/features/path/types.ts` (`PACKS`).
- **SCOREBOARD-FR-16** (Built): The scoreboard is capped at 1000 results per measure and 5000 in total.
  - Acceptance: a result over the cap shows "The scoreboard is full. Download your results, then delete some old ones.".
  - Source: `actions.ts` (`saveScoreAction`); `SCORE_LIMITS` in `values.ts`.

## Non-functional requirements

- **SCOREBOARD-NFR-01** (Built): Touch targets are at least 44 pixels on phones.
  - Source: `Scoreboard.tsx` (`min-h-11`, starter cards `min-h-11`); `layout.tsx`.
- **SCOREBOARD-NFR-02** (Built): Field text is 16 pixels on phones and tablets.
  - Source: `layout.tsx`.
- **SCOREBOARD-NFR-03** (Built): The board is usable by screen reader.
  - Acceptance: the measure group is labelled "Choose a measure"; the progress bar has a label and a value text; the chart has a description; errors use `role="alert"`; the saved message is a status line.
  - Source: `Scoreboard.tsx`; `ScoreChart.tsx`; `ResultForm.tsx`.
- **SCOREBOARD-NFR-04** (Built): The owner always comes from the signed-in session.
  - Source: `actions.ts` (`validateIdentity`).
- **SCOREBOARD-NFR-05** (Partial): Retention. Results are kept until deleted; no time limit was found (Unknown).
  - Source: `webui/src/features/path/lib/store.ts`.
- **SCOREBOARD-NFR-06** (Unknown): Health-related data. The measures can hold health-related numbers (for example a mock-exam score or a race time). No specific consent step or data-protection notice was found on this page. Needs a product and compliance decision.
  - Source: `values.ts` (starter list); `webui/src/features/path/types.ts` (pack safety lines).
- **SCOREBOARD-NFR-07** (Unknown): Language. All on-screen text is English in the source; no setting for other languages was found.

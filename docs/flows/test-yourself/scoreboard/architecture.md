# Scoreboard: architecture

This file lists the parts of the Scoreboard, how a request travels through them, and what leaves the server. For the whole web app, see `../../../webui/architecture.md`.

## Parts

- **Route page** (`webui/src/app/(authenticated)/test-yourself/scores/page.tsx`): server component. Checks the person, reads the active path and the scoreboard data, and renders the header, the empty state or the board. It passes today's date to the board as a prop, so the server and browser show the same first frame.
- **Loading state** (`scores/loading.tsx`): a placeholder with "Loading your scoreboard" (hidden text).
- **Error state** (`scores/error.tsx`): a client component with a retry button.
- **Section layout** (`webui/src/app/(authenticated)/test-yourself/layout.tsx`): sign-in check, subject scope, touch sizes. Shared.
- **Board** (`webui/src/features/path/scores/components/Scoreboard.tsx`): client component. Chooses the measure, shows its details, the stats, the chart, the history, the result form, the CSV download and the starter list.
- **Measure form** (`components/MeasureForm.tsx`): creates or edits a measure (name, kind, unit, direction, target).
- **Result form** (`components/ResultForm.tsx`): adds or edits a result (value, date, note).
- **History** (`components/History.tsx`): the list of results, newest first, with "Personal best" marked, and Edit and Delete for each.
- **Chart** (`components/ScoreChart.tsx`): a line chart of the results over time, drawn as an image with a text description.
- **Delete confirm** (`components/ConfirmDelete.tsx`): a two-tap button.
- **Server actions** (`webui/src/features/path/scores/actions.ts`):
  - `saveMetricAction`: creates or changes a measure.
  - `deleteMetricAction`: deletes a measure and its results.
  - `saveScoreAction`: adds or changes a result, and records it in the activity log.
  - `deleteScoreAction`: deletes a result and its activity entry.
- **Path data** (`webui/src/features/path/lib/store.ts`): `readPaths`, `readScores` and `updateScores` for the `path.scores` store.
- **Active path** (`webui/src/features/path/lib/paths.ts`): `activePath` picks the active path.
- **Scope** (`scores/lib/scope.ts`): `scoresForPath` keeps the measures and results for one path.
- **Stats** (`scores/lib/stats.ts`): `summarize` (latest, best, previous, first, ordered), `beats` (which value is better for a direction) and `progressToTarget`.
- **Comparison** (`scores/lib/compare.ts`): `describeChange` gives the signed change and whether it is better, worse or the same.
- **Values** (`scores/lib/values.ts`): the limits, the kinds (number, time, percent), `parseValue` (reads what the person typed), `formatValue`, `formatDate`, and the starter lists.
- **CSV** (`scores/lib/csv.ts`): `toCsv` builds the download, starting with a byte order mark so accents read correctly in Excel.
- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): `recordActivity` and `removeActivity` keep the activity entries in step with results.
- **Pack information** (`webui/src/features/path/types.ts`): `PACKS` gives each pack's name and safety line.

## Server and browser split

- **Browser**: the board, the forms, the chart and the CSV download. Nothing is stored in the browser except the form inputs while they are being typed.
- **Server**: reads and writes the score data, checks each change, and writes the activity entries. The owner always comes from `validateIdentity()`; the browser never sends a username.
- **Why it matters**: every change goes through a server action, so a limit or a rule is checked once on the server, and the measure's unit cannot be changed through the browser.

## Request path

```text
Page load
  → validateIdentity (signed-in person)
  → readPaths and activePath (the active path)
  → readScores, then scoresForPath (this path's measures and results)
  → Scoreboard renders with the measures, the results and today's date
```

```text
Person saves a result ("Save result")
  → ResultForm parses the value (parseValue, in the browser, for a quick message)
  → saveScoreAction (server action)
      → validateIdentity; zod check of the input
      → readPaths: the result's path must exist
      → the measure must exist; the value is parsed with the measure's unit
      → limits: 1000 results per measure and 5000 in total
      → updateScores (one read-then-write of the path.scores store, in the path store)
      → returns { newBest }
  → on success: recordActivity adds an entry for the day of the result (area: body for Sport, knowledge for Medicine, craft otherwise)
  → the board shows the new result and, if it is a new best, "Saved. That is your new personal best."
```

```text
Person deletes a measure
  → deleteMetricAction: removes the measure and its results
  → removeActivity removes the matching activity entries
```

## Connections to other apps

- **My Path** (`/path/map`, and the other My Path screens): owns the paths and the path data. The Scoreboard reads the active path and writes into the same scores store.
- **Activity log**: each saved result is recorded there, so it shows in the person's activity history. Deleting a result or measure removes those entries.
- **Learning and pack information**: the safety line comes from the pack of the path.

## AI and external calls

- **None.** No model calls were found in the Scoreboard files. The app does not send data outside the server.
- **eu-compliance-review applies**: the app stores health-related and personal measures (for example a mock-exam score or a race time) in the person's data folder. Retention and export rules are relevant. The download is a CSV of all results.

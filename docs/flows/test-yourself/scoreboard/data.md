# Scoreboard: data

This file lists every record the Scoreboard reads or writes. The measures and results are stored with My Path's scores, in one document per person. Each result also adds an entry to the activity log. The app makes no model calls.

## Where the data is kept

- **Storage**: one JSON document per person for the scores, in the user data folder (`USER_DATA_DIR`, or `DATA_DIR/user-data` by default). The namespace is `path.scores`, so the file is `path.scores.json` inside the person's folder. Written by `webui/src/features/path/lib/store.ts` through `readUserData` and `updateUserData`.
- **Owner key**: the signed-in person's username, from `validateIdentity()` in each server action.
- **Path key**: each measure and result carries the id of its path. The page shows only the active path's records (`scoresForPath`).
- **Activity log**: one entry per result, written by `recordActivity` in `webui/src/features/activity-log/lib/store.ts`. Removed when the result or its measure is deleted.
- **Limits** (`scores/lib/values.ts`, `SCORE_LIMITS`):
  - Measure name: up to 60 characters.
  - Unit: up to 20 characters.
  - Note: up to 200 characters.
  - Typed result value: up to 20 characters.
  - Measures per path: 20.
  - Results per measure: 1000.
  - Results in total: 5000.

## Stored records

### Record 1: the scores document

- **Key**: the whole document is one JSON object in `path.scores`.
- **Written by**: the measure and result actions (`saveMetricAction`, `deleteMetricAction`, `saveScoreAction`, `deleteScoreAction`).
- **Shape**: a list of measures and a list of results (`ScoreDoc`).

**Fields of a measure** (`Metric` in `webui/src/features/path/types.ts`)

- `id`: text. A unique id made by the app. Set by the app.
- `pathId`: text. The path the measure belongs to. Set by the app from the active path.
- `name`: text. What is measured, for example "Race time". Required, 1 to 60 characters. Set by the person.
- `unit`: text. The unit, such as "s" (for a time, always stored as seconds), "%" (percent), "kg", or a typed unit. Optional; up to 20 characters. Fixed after the measure is saved. Set by the person or by the starter list.
- `better`: one of `higher` or `lower`. The direction that counts as better. Set by the person or by the starter list. Default: `higher`.
- `target`: a number, or null. The goal value, in the measure's unit (for a time, in seconds). Optional. Set by the person.

**Fields of a result** (`Score` in `webui/src/features/path/types.ts`)

- `id`: text. A unique id made by the app. Set by the app.
- `pathId`: text. The path the result belongs to. Set by the app.
- `metricId`: text. The measure it belongs to. Set by the app.
- `value`: a number, in the measure's unit (a time is stored as seconds). Required. Set by the person; parsed by `parseValue`, which accepts "2:05.4" style times, plain numbers, and percentages.
- `date`: text, in the form year-month-day (`YYYY-MM-DD`). Required. Must be today or earlier (one extra day is allowed for time zones). Set by the person.
- `note`: text. Optional; up to 200 characters. Set by the person.

## Example (made-up values)

Example: one measure for a race time, with two results.

- Key: `path.scores`
- Value (shortened):

```text
{
  "metrics": [
    {
      "id": "metric-001",
      "pathId": "path-001",
      "name": "Race time",
      "unit": "s",
      "better": "lower",
      "target": 120
    }
  ],
  "scores": [
    {
      "id": "score-001",
      "pathId": "path-001",
      "metricId": "metric-001",
      "value": 126.4,
      "date": "2026-11-02",
      "note": "Windy day"
    },
    {
      "id": "score-002",
      "pathId": "path-001",
      "metricId": "metric-001",
      "value": 125.4,
      "date": "2026-12-10",
      "note": ""
    }
  ]
}
```

(The ids and the path id are made-up values. The time of 126.4 seconds is shown as "2:06.4" on screen.)

### Record 2: activity entries (written alongside results)

- **Owner**: the same person.
- **Written by**: `recordActivity` after a result is saved. One entry per result, with: a key `score:[result id]`, the result's date, source "path", an area ("body" for the sport pack, "knowledge" for the medicine pack, "craft" for other packs), proof "measured", and label "Scoreboard result".
- **Removed by**: `removeActivity` when the result is deleted, or when its measure is deleted (all of its results' keys).
- **Fields**: owned by the activity log; not documented here beyond the above.

## Not saved

- **CSV file**: made in the browser on request (`download` in `Scoreboard.tsx`); not written to the server.
- **Starter choices**: a starter creates a measure; the starter list itself is not stored.

## Lifecycle

- **Created**: a measure when the person adds one or picks a starter; a result when it is saved.
- **Changed**:
  - A measure's name, direction or target can change. The unit cannot change after it is saved (the server keeps the old unit).
  - A result can change its value, date and note.
- **Deleted**:
  - A result is removed by "Delete" (two taps), and its activity entry is removed.
  - A measure is removed by "Delete measure" (two taps), with all of its results and their activity entries.
  - A path's measures and results are not removed by this app when the path is deleted (not traced; see the My Path documentation).
- **Exported**: "Download all results (CSV)" writes a CSV with the header "Measure,Date,Result,Number,Unit,Note" (the file starts with a byte order mark). Nothing is written to the server.
- **Old records**: the scores document is read leniently: missing lists become empty lists (`scoreDoc` in `webui/src/features/path/lib/store.ts`).
- **Retention**: kept until deleted. No time limit was found in the files read.

## Links to other apps' data

- **My Path**: owns the paths and the active path id. The Scoreboard reads the path list (`path` namespace) to check the path exists and to pick the active path. It does not change the path list.
- **Activity log**: see Record 2.
- **Challenges, MCQ Generator, and other tools**: not read or written.

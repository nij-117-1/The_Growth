# The Edge: data

## Stored records

### 1. Lines

- **Name**: The Edge lines.
- **Storage**: a per-user file `gym.edge.json` in the user's folder under the user data folder (`USER_DATA_DIR`, default `DATA_DIR/user-data`). It holds a list of lines.
- **Owner key**: the signed-in user's name (folder name), set on the server.
- **Subject key**: none.
- **Limits**: up to 12 lines; up to 100 results per line; the skill name up to 80 characters; the task up to 1200; the answer up to 4000.
- **Write frequency**: on add, remove, each call, each send, each stop, each drill (drill saves nothing).

Fields of one line:

- `id`: text. Made on the server. App.
- `name`: text, up to 80 characters. Person types it (or picks a starter). Required.
- `proven`: whole number, 0 to 10. The highest bar cleared. App.
- `open`: the open bar, or none. See 2.
- `history`: list of results, newest first, up to 100. See 3.

Example (made-up values, labelled Example):

```json
{
  "id": "example-line-1",
  "name": "Example skill: saying no",
  "proven": 1,
  "open": null,
  "history": [
    {
      "level": 1,
      "call": true,
      "cleared": true,
      "task": "Example task text.",
      "response": "Example answer text.",
      "seconds": 240,
      "checks": [{ "id": "time", "label": "Sent within 300 seconds.", "met": true, "note": "You took 240 seconds." }],
      "at": "2027-01-01T10:00:00.000Z"
    }
  ]
}
```

### 2. Open bar (on the line)

- Present while a bar is in progress; `null` otherwise.
- Fields: `level` (1 to 10), `call` (yes or no: "Yes, I will" is yes), `task` (text written by the model), `startedAt` (time), `submittedAt` (time or none, set on the first send), `response` (your typed answer, up to 4000 characters).
- Written by the server at start and at send.

### 3. Result (in history)

- Fields: `level`, `call`, `cleared` (yes if every check was met), `task`, `response`, `seconds` (from start to send, or to the close time), `checks` (a list of `{ id, label, met, note }`), and `at` (time).
- Checks are: `time` (always), `words` (when the bar has a word limit), and one per rule of the bar (for example `answers`, `example`, `plain`, `objection`, `limits`). Rule ids come from `ladder.ts`.
- Gave-up results have a check `gave-up` with met no.

### 4. Browser draft (local storage)

- **Name**: the answer draft.
- **Storage**: the browser's local storage, under a key built from the line id and the bar's start time.
- **Write frequency**: each keystroke. Removed after a successful send.
- **Content**: your typed answer, as text. It is kept in the browser only.

## The ten bars (fixed rules, in `ladder.ts`)

- Level 1: answer it, in 5 minutes (300 seconds). Rule "answers".
- Level 2: add one concrete example. Rule "example".
- Level 3: less time, 4 minutes (240 seconds).
- Level 4: a ten-year-old must follow it. Rule "plain".
- Level 5: 150 words at most.
- Level 6: answer the strongest objection. Rule "objection".
- Level 7: less time, 3 minutes (180 seconds).
- Level 8: say where your answer fails. Rule "limits".
- Level 9: 100 words at most.
- Level 10: less time, 90 seconds.

Each level keeps the limits and rules below it. The line's `proven` moves up only when a bar is cleared.

## Lifecycle

- **Created**: a line on add; a bar on a call.
- **Changed**: on call, send, stop, drill (no change), and when a bar closes (`proven` and `history`).
- **Deleted**: a line on remove, with its history. Draft in the browser is not removed by the server.
- **Exported**: none.
- **Old records**: none documented; the history is capped at 100.

## Links to other apps' data

- None in code. The Edge does not write to the practice log, progress, or activity log.

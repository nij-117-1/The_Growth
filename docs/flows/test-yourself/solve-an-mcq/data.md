# Solve an MCQ: data

This file lists every record Solve an MCQ reads or writes. The app keeps its data in the person's session for this tool, on the server. The screenshot is never saved. The model call stores nothing.

## Where the data is kept

- **Storage**: one JSON file per person and tool in the user data folder (`USER_DATA_DIR`, or `DATA_DIR/user-data` by default). The file name is `sessions-practice.testing-portal.solver.json`. Written by `webui/src/features/sessions/lib/session-repo.ts`.
- **Owner key**: the signed-in person's username, from `validateIdentity()` in the session action. The browser does not send it.
- **Session list**: sessions with an id, a name, and created and updated times, plus a map of key to text value for each session.
- **Write frequency**: batched and debounced, one request at a time (`session-storage.ts`). Leaving the page saves the queue.
- **Limits**: 100 sessions per tool; one value up to 2 MB; one session up to 8 MB.
- **Fallback**: if the server cannot be reached, the app saves to this device only and says so ("Saved on this device only").

## Stored records

### Record 1: the draft and its result

- **Key inside the session**: `practice.testing-portal.solver.v1`.
- **Written by**: the form on each field change, and by the result when a solve finishes or is cleared (`usePersistedForm.ts`).
- **Shape**: an envelope with `form`, `result` (or null) and `savedAt` (optional, an ISO date-time text).

**Fields inside `form`**

- `question`: text. The question, without its options. Trimmed. Up to 2000 characters. Empty is allowed only when a screenshot is attached. Set by the person (typed or pasted).
- `context`: text. Optional context, such as the subject. Trimmed. Up to 500 characters. Default: empty. Set by the person.
- `option_count`: whole number. How many options are in use, from 2 to 6. Default: 4. Set by the person with Add option and Remove option.
- `options`: an object with six texts, `A` to `F`. Each up to 500 characters. `A` and `B` are required when in use; `C` to `F` default to empty. Set by the person (typed or pasted).
- `user_choice`: one letter, or empty. The person's guess. Must be one of the letters in use. Set by the person.
- `has_image`: true or false. Whether a screenshot is attached at the time of the solve. Set by the app from the file picker.

**Fields inside `result`**

- `correct_option`: one letter. The option the model judges correct. Set by the model; the letters offered are those in use (or A to F when only a screenshot is given).
- `reasoning`: text. One line per option, in Markdown, saying whether each is right or wrong and why. Set by the model. Shown in the solution. A JSON list in this text is turned into a Markdown list for display.
- `user_choice`: one letter, or empty. A copy of the person's guess at the time of the solve. Set by the app.
- `status`: text. "success" for a saved solution. Set by the app.

## Example (made-up values)

Example: one session's draft, with a solved question and a guess.

- Key: `practice.testing-portal.solver.v1`
- Value (shown as JSON, shortened):

```text
{
  "form": {
    "question": "Which HTTP method is safe and idempotent for reading data?",
    "context": "Web basics quiz",
    "option_count": 4,
    "options": { "A": "POST", "B": "GET", "C": "PATCH", "D": "CONNECT", "E": "", "F": "" },
    "user_choice": "A",
    "has_image": false
  },
  "result": {
    "correct_option": "B",
    "reasoning": "- **A** wrong: POST changes server state.\n- **B** right: GET only reads.\n- **C** wrong: PATCH changes state.\n- **D** wrong: CONNECT opens a tunnel.",
    "user_choice": "A",
    "status": "success"
  },
  "savedAt": "2027-01-01T09:30:00.000Z"
}
```

## Not saved

- **The screenshot file**: held in the page's memory only. The form saves "has image" as a flag, but the image itself is not stored anywhere. The hint under the screenshot field says it is "Not saved between visits."
- **Copy and Download files**: made in the browser when pressed; not written to the server.

## Lifecycle

- **Created**: when the form is first saved in a session.
- **Changed**: each field edit; each solve (replaces `result`); "Regenerate" (replaces `result`).
- **Deleted**:
  - "Clear and start new" writes the default form and clears `result`.
  - "Reset to defaults" does the same.
  - "Clear this MCQ solve" removes the draft key from the session.
  - Deleting the session removes its values.
- **Exported**: "Copy" and "Download" only; not stored.
- **Old records**: a saved draft that no longer matches the schema keeps the parts that still match and fills the rest with defaults (`restorePartial` in `usePersistedForm.ts`).
- **Retention**: kept until the person deletes the session or the draft. No automatic expiry was found in the files read.

## Links to other apps' data

- The MCQ Generator's "Ask AI again" check uses the same solver action and sends the question and options. It stores nothing in this app's data. See `../mcqs/data.md`.
- No other app's records are read.

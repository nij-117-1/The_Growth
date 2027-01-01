# Expert Answer: data

This file lists every record Expert Answer reads or writes. It keeps two saved records in the person's session for this tool: the current draft and its answer, and the list of past answers. The model call stores nothing.

## Where the data is kept

- **Storage**: one JSON file per person and tool in the user data folder (`USER_DATA_DIR`, or `DATA_DIR/user-data` by default). The file name is `sessions-practice.testing-portal.answer.json`. Written by `webui/src/features/sessions/lib/session-repo.ts`.
- **Owner key**: the signed-in person's username, from `validateIdentity()` in the session action. The browser does not send it.
- **Write frequency**: batched and debounced, one request at a time. Leaving the page saves the queue.
- **Limits**: 100 sessions per tool; one value up to 2 MB; one session up to 8 MB.
- **Fallback**: if the server cannot be reached, the app saves to this device only and says so.

## Stored records

### Record 1: the draft and the current answer

- **Key inside the session**: `practice.testing-portal.answer.v1`.
- **Written by**: the form on each field change, and by the answer when it arrives or is cleared (`usePersistedForm.ts`).
- **Shape**: an envelope with `form`, `result` (or null) and `savedAt` (optional, ISO date-time text).

**Fields inside `form`**

- `question`: text. The question. Required. Up to 2000 characters. Set by the person (typed, or an example).
- `context`: text. Who the answer is for. Required. Up to 200 characters. Default: "Job Interview for Senior Developer". Set by the person.
- `difficulty`: text. How deep the answer goes. Required. Up to 100 characters. Default: "Expert". Options offered: Beginner, Intermediate, Advanced, Expert, or a typed value. Set by the person.
- `response_format`: one of four values: `bullet_points`, `paragraph`, `step_by_step`, `technical_whitepaper`. Default: `bullet_points`, shown as "Bullet Points". Set by the person.
- `custom_instructions`: text. Optional. Up to 1000 characters. Default: empty. Set by the person.

**Fields inside `result`**

- `answer_text`: text. The answer in Markdown, at least 40 characters. Set by the model.
- `key_concepts_covered`: a list of 1 to 12 short texts. Set by the model.
- `follow_up_questions`: a list of up to 6 texts, each 5 to 300 characters. Shown: the first 3. Default: empty list for answers saved before follow-ups existed. Set by the model.
- `question`: text. The question this answer responds to. Added by the page after a run; missing in older saves. Set by the app.
- `status`: text. "success" for a saved answer. Set by the app.

### Record 2: past results

- **Key inside the session**: `practice.testing-portal.answer.history.v1`.
- **Written by**: the page, after each successful answer, and by "Clear history".
- **Shape**: a list, newest first, with at most 20 entries (`RESULT_HISTORY_LIMIT` in `useResultHistory.ts`). Each entry has:
  - `id`: text. A unique id made by the app (time plus random characters). Set by the app.
  - `label`: text. Short name for the list, from the question: spaces collapsed, at most 80 characters, cut at a word; "Untitled question" if empty. Set by the app.
  - `savedAt`: text. ISO date-time when it was saved. Set by the app.
  - `form`: the form values at the time of the answer (the same fields as Record 1's `form`).
  - `result`: the answer (the same fields as Record 1's `result`).

## Example (made-up values)

Example: the draft for one answer, with a past result that points at it.

- Key: `practice.testing-portal.answer.v1`
- Value (shortened):

```text
{
  "form": {
    "question": "How would you design a rate limiter?",
    "context": "Job Interview for Senior Developer",
    "difficulty": "Expert",
    "response_format": "bullet_points",
    "custom_instructions": ""
  },
  "result": {
    "answer_text": "Start with the requirement: limit each client to a fixed number of requests per window...",
    "key_concepts_covered": ["Token bucket", "Distributed counters"],
    "follow_up_questions": ["How would you share counters across servers?"],
    "question": "How would you design a rate limiter?",
    "status": "success"
  },
  "savedAt": "2027-01-01T10:15:00.000Z"
}
```

- Key: `practice.testing-portal.answer.history.v1`
- Value (one entry, shortened):

```text
[
  {
    "id": "example-id-1",
    "label": "How would you design a rate limiter?",
    "savedAt": "2027-01-01T10:15:00.000Z",
    "form": { "question": "How would you design a rate limiter?", "context": "Job Interview for Senior Developer", "difficulty": "Expert", "response_format": "bullet_points", "custom_instructions": "" },
    "result": { "answer_text": "Start with the requirement...", "key_concepts_covered": ["Token bucket"], "follow_up_questions": [], "question": "How would you design a rate limiter?", "status": "success" }
  }
]
```

## Not saved

- **Copy and Download files**: made in the browser when pressed; not written to the server.

## Lifecycle

- **Created**: the draft on the first save in a session; a past result each time an answer succeeds.
- **Changed**: each field edit changes the draft; a new answer replaces the draft's answer; a follow-up changes the question field and then the answer.
- **Deleted**:
  - "Clear history" removes every past result.
  - "Reset to defaults" writes the default form and clears the draft's answer. Past results stay.
  - "Clear saved draft" removes the draft key.
  - Past results are removed when the list passes 20 entries (the oldest goes first).
  - Deleting the session removes its values.
- **Open**: replaces the form values and the draft's answer with the entry's copy. The entry stays in the list.
- **Exported**: "Copy" and "Download" only; not stored.
- **Old records**: a past result or draft that does not match the schema is skipped or partly restored (`parseEntries` and `restorePartial`). Answers saved before follow-ups have an empty follow-up list, and answers saved before the question field was added show no "Question:" line.
- **Retention**: kept until deleted, or until pushed out by the 20-entry limit. No time limit was found in the files read.

## Links to other apps' data

- None. No other app's records are read or written.

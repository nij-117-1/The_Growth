# MCQ Generator: data

This file lists every record the MCQ Generator reads or writes. The generator does not keep its own database. It saves everything in the person's session for this tool, on the server. The model call stores nothing.

## Where the data is kept

- **Storage**: one JSON file per person and per tool, in the user data folder (`USER_DATA_DIR`, or `DATA_DIR/user-data` by default). The file name is `sessions-practice.testing-portal.mcq.json` inside the person's folder. The folder and file are written by `webui/src/features/sessions/lib/session-repo.ts`.
- **Owner key**: the signed-in person's username, taken from `validateIdentity()` in the server action. The browser never sends the username (`webui/src/features/sessions/actions/sessions.ts`).
- **Session list**: the file holds a list of sessions (each with an id, a name, and created and updated times) and, for each session, a map of key to text value. The keys used by this app are listed below.
- **Write frequency**: edits are batched and sent after a short wait (debounced, one request at a time, in order). Leaving the page or a session saves what is still queued (`session-storage.ts`).
- **Limits** (from `session-repo.ts`): up to 100 sessions per tool; one value up to 2 MB; one session up to 8 MB.
- **Fallback**: if the server cannot be reached, the app saves to this device only and shows "Saved on this device only".

## Stored records

### Record 1: the draft and its result

- **Key inside the session**: `practice.testing-portal.mcq.v1`.
- **Written by**: the form, whenever a field changes (`usePersistedForm.ts`), and when a result arrives or is cleared.
- **Shape**: an envelope with three parts:
  - `form`: the form values (listed below).
  - `result`: the last set of questions, or null.
  - `savedAt`: the time of the last save, as an ISO date-time text (optional).

**Fields inside `form`**

- `topic`: text. What the questions are about. Required. Allowed length: 1 to 200 characters. Set by the person.
- `question_type`: text. The style of the questions. Required. 1 to 100 characters. Default in the form: "practical". Options offered: Academic, Practical, Scenario-based, Conceptual, Recall, or a typed value. Set by the person.
- `num_questions`: whole number. How many questions to make. 1 to 10. Default in the form: 3. Set by the person with a slider.
- `difficulty_level`: text. Required. 1 to 100 characters. Default in the form: "advanced". Options offered: Beginner, Intermediate, Advanced, Expert, or a typed value. Set by the person.
- `context_setting`: text. Who the questions are for, for example an interview. Required. 1 to 200 characters. Default in the form: "Senior Backend Engineer Interview". Set by the person.
- `custom_instructions`: text. Optional extra instructions. Up to 1000 characters. Default: empty. Set by the person.
- `past_questions`: text. One question per line, to avoid repetition. Up to 5000 characters. Only the last 5 lines are sent to the model. Default: empty. Set by the person, or filled by the app when "Generate more" is pressed.

**Fields inside `result`**

- `questions`: a list of questions. Each question has:
  - `question_text`: text. The question, in Markdown. Set by the model.
  - `options`: an object with four texts, `A`, `B`, `C` and `D`. Each is 1 to 500 characters from the model. Set by the model, then shuffled by the app.
  - `correct_answer`: one letter, A to D. The option that is right. Set by the model, moved by the app when it shuffles.
  - `explanation`: text. Why the right option is right. Empty for sets saved before explanations existed. Set by the model.
- `status`: text. Always "success" for a saved set. Set by the app.

### Record 2: the answers

- **Key inside the session**: `practice.testing-portal.mcq.v1.answers`.
- **Written by**: the quiz, on each answer, confidence change, retry, reset, and when questions no longer on screen are removed.
- **Shape**: an object. Its keys are the question texts exactly as stored. Each value has:
  - `selected`: one letter, A to D, or missing when not answered. Set by the person.
  - `confidence`: one of `guess`, `fair` or `sure`, or missing. Shown on screen as "Guessed", "Fairly sure" and "Sure". Set by the person. Optional.

## Example (made-up values)

Example: one session's draft record, with one question answered.

- Key: `practice.testing-portal.mcq.v1`
- Value (shown as JSON, shortened):

```text
{
  "form": {
    "topic": "HTTP Caching",
    "question_type": "practical",
    "num_questions": 2,
    "difficulty_level": "intermediate",
    "context_setting": "Backend Interview",
    "custom_instructions": "",
    "past_questions": ""
  },
  "result": {
    "questions": [
      {
        "question_text": "Which header sets how long a browser may reuse a response?",
        "options": { "A": "ETag", "B": "Cache-Control", "C": "Vary", "D": "Expires-Date" },
        "correct_answer": "B",
        "explanation": "Cache-Control with max-age sets the reuse time. The other headers do not set it."
      }
    ],
    "status": "success"
  },
  "savedAt": "2027-01-01T09:00:00.000Z"
}
```

- Key: `practice.testing-portal.mcq.v1.answers`
- Value: `{ "Which header sets how long a browser may reuse a response?": { "selected": "B", "confidence": "sure" } }`

## Lifecycle

- **Created**: when the person first edits the form in a session, or the first time a session opens.
- **Changed**:
  - Each field edit updates the form values.
  - A new set replaces `result`.
  - "Generate more" replaces `result` with the old and new questions together, and adds the old question texts to `past_questions`.
  - Each answer updates one entry in the answers record.
- **Deleted**:
  - "Reset to defaults" writes the default form values and clears `result`; it does not remove the key.
  - "Clear this MCQ set" removes the draft key from the session.
  - "New set" writes `result` as null. The old answers stay in the answers record until a new set is shown, then entries for questions not on screen are removed.
  - Deleting the whole session removes its values (`session-repo.ts`).
- **Exported**: "Copy" and "Download" create a Markdown text on the device. Nothing is written to the server. The download file is named `mcq-set.md`.
- **Old records**: when the saved draft does not match the current schema, the app keeps the parts that still match and fills the rest with defaults (`usePersistedForm.ts`, `restorePartial`). A set saved before explanations existed shows no "Why" text.
- **Retention**: kept until the person deletes the session or clears the draft. No automatic expiry was found in the code (see README, Open questions).

## Links to other apps' data

- **Solve an MCQ** and the "Ask AI again" check send the question and options to the model, and store nothing. Its own data is separate; see `../solve-an-mcq/data.md`.
- No other app's records are read.

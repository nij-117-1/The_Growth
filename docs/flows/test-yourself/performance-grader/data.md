# Performance Grader: data

This file lists every record the Performance Grader reads or writes. The app keeps its data in the person's session for this tool, on the server. The photo is not saved, but its file name is kept in the saved answer text. The model call stores nothing.

## Where the data is kept

- **Storage**: one JSON file per person and tool in the user data folder (`USER_DATA_DIR`, or `DATA_DIR/user-data` by default). The file name is `sessions-practice.grader.json`. Written by `webui/src/features/sessions/lib/session-repo.ts`.
- **Owner key**: the signed-in person's username, from `validateIdentity()` in the session action.
- **Key name**: the draft key is `practice.grader.v1`. The older grader form on the Testing Portal page uses the same key name. Whether the two screens share stored data depends on which session each one uses; this was not traced.
- **Write frequency**: batched and debounced, one request at a time. Leaving the page saves the queue.
- **Limits**: 100 sessions per tool; one value up to 2 MB; one session up to 8 MB.
- **Fallback**: if the server cannot be reached, the app saves to this device only and says so.

## Stored records

### Record 1: the draft and the grade

- **Key inside the session**: `practice.grader.v1`.
- **Written by**: the form on each field change, and by the report when a grade arrives or is cleared (`usePersistedForm.ts`).
- **Shape**: an envelope with `form`, `result` (or null) and `savedAt` (optional, ISO date-time text).

**Fields inside `form`** (`GraderFormSchema` in `webui/src/features/practice/grader/types/index.ts`)

- `scenario`: text. "Situation (optional)". The setting the question sits in. Up to 500 characters. Default: empty. Set by the person.
- `question_asked`: text. "Question or task". Required. Up to 2000 characters. Default: empty. Set by the person.
- `target_objective`: text. "What a good answer must achieve (optional)". Up to 1000 characters. Default: empty. Set by the person.
- `expected_level`: text. "Expected level". Required. Up to 100 characters. Default: "intermediate". Options offered: Beginner (`beginner`), Intermediate (`intermediate`), Expert (`expert`), or a typed value. Set by the person.
- `user_answer_text`: text. "Your answer". Up to 5000 characters. Default: empty. Set by the person. A photo can stand in for it.

**Fields inside `result`** (`GradingResponse` in `types/index.ts`, plus the app's extra fields)

- `combined_analysis`: text. Two to four sentences on what the submission says and how well it fits. Set by the model. Shown under "Full analysis".
- `score`: a number from 0.0 to 10.0. Set by the model.
- `strengths`: a list of short texts (at most 10 in the schema; the prompt asks for at most 3). Set by the model. Default: empty list.
- `weaknesses`: a list of short texts (at most 10 in the schema; the prompt asks for at most 4). Set by the model. Default: empty list.
- `detailed_feedback`: text. How to improve, as a short Markdown list. Set by the model.
- `top_fix`: text, optional. The one change that raises the score most. Set by the model. Missing in grades saved before it existed.
- `improved_answer`: text, optional. A stronger version of the answer, labelled AI-written on screen. Set by the model. Missing in older grades.
- `is_target_met`: true or false. Whether the objective was met. Set by the model.
- `status`: text. "success". Set by the app.
- `graded_question`: text, optional. The question the grade is for. Set by the app. Used to compare with the last try at the same question.
- `graded_answer`: text, optional. The answer graded, with "[photo: file name]" added on a new line when a photo was attached. Set by the app.
- `previous_score`: a number, optional. The score of the last try at the same question, if any. Set by the app.
- `attempts`: a list of up to six numbers, oldest first, optional. The scores of the tries on this question. Set by the app. Older drafts without it are read as one try.

## Example (made-up values)

Example: one grade with a photo attached, and a second try at the same question.

- Key: `practice.grader.v1`
- Value (shortened):

```text
{
  "form": {
    "scenario": "A customer is angry that their order arrived late.",
    "question_asked": "How would you de-escalate this situation?",
    "target_objective": "Calm the customer and offer a resolution",
    "expected_level": "intermediate",
    "user_answer_text": "I would listen and offer a refund.\n[photo: handwritten-note.png]"
  },
  "result": {
    "combined_analysis": "The answer offers a refund but does not name the customer's frustration.",
    "score": 6.5,
    "strengths": ["Offers a concrete remedy"],
    "weaknesses": ["Does not acknowledge the feeling"],
    "detailed_feedback": "- Name the frustration first.\n- Then offer the refund.",
    "top_fix": "Name the customer's frustration before you offer anything.",
    "improved_answer": "I am sorry your order is late. I can see why that is frustrating...",
    "is_target_met": false,
    "status": "success",
    "graded_question": "How would you de-escalate this situation?",
    "graded_answer": "I would listen and offer a refund.\n[photo: handwritten-note.png]",
    "previous_score": 4.5,
    "attempts": [4.5, 6.5]
  },
  "savedAt": "2027-01-01T11:00:00.000Z"
}
```

## Not saved

- **The photo**: held in memory only. The form keeps the file name inside the answer text, not the file. The hint says "Not saved between visits."
- **Copy and Download files**: made in the browser; not written to the server.

## Lifecycle

- **Created**: the draft on the first save in a session; a grade when one is returned.
- **Changed**: each field edit changes the draft; a new grade replaces `result`, and the trail is updated by `nextTrail` in `lib/attempts.ts`. A grade of the same answer replaces the last trail point instead of adding one.
- **Trail limit**: at most six points are kept for one question; older points drop off.
- **Deleted**:
  - "Reset to defaults" and "Clear saved draft" write the default form and clear the grade, including the trail.
  - Deleting the session removes its values.
  - Changing the question text starts a new trail: a grade for a different question is not compared (`lib/compare.ts`).
- **Exported**: "Copy" and "Download" only; not stored.
- **Old records**: a draft saved before the trail existed reads as one try. A draft saved before `top_fix` and `improved_answer` existed shows without those parts.
- **Retention**: kept until deleted. No time limit was found in the files read.

## Links to other apps' data

- The Theoretical Questions card uses the same grade shape and saves its grades in its own record (`../theoretical-questions/data.md`).
- The Testing Portal page reads and writes the same draft key (`practice.grader.v1`). See `webui/src/features/practice/grader/components/pages/GraderPage.tsx`.

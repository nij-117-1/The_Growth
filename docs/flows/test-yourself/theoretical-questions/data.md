# Theoretical Questions: data

This file lists every record Theoretical Questions reads or writes. The app keeps its data in the person's session for this tool, on the server. The question set, the person's answers, grades and model answers are all saved there. Images are not saved. The model calls store nothing.

## Where the data is kept

- **Storage**: one JSON file per person and tool in the user data folder (`USER_DATA_DIR`, or `DATA_DIR/user-data` by default). The file name is `sessions-practice.testing-portal.theoretical.json`. Written by `webui/src/features/sessions/lib/session-repo.ts`.
- **Owner key**: the signed-in person's username, from `validateIdentity()` in the session action.
- **Write frequency**: batched and debounced, one request at a time. Leaving the page saves the queue.
- **Limits**: 100 sessions per tool; one value up to 2 MB; one session up to 8 MB.
- **Fallback**: if the server cannot be reached, the app saves to this device only and says so.

## Stored records

### Record 1: the draft and its question set

- **Key inside the session**: `practice.testing-portal.theoretical.v1`.
- **Written by**: the form on each field change, and by the question set when it arrives or is cleared (`usePersistedForm.ts`).
- **Shape**: an envelope with `form`, `result` (or null) and `savedAt` (optional, ISO date-time text).

**Fields inside `form`**

- `topic`: text. What the questions are about. Required. Up to 200 characters. Set by the person.
- `question_type`: text. Required. Up to 100 characters. Default: "architectural". Options offered: Academic, Practical, Case Study, Philosophical, Architectural, or a typed value. Set by the person.
- `num_questions`: whole number. From 1 to 5. Default: 2. Set by the person with the slider.
- `difficulty_level`: text. Required. Up to 100 characters. Default: "advanced". Options offered: Basic, Intermediate, Advanced, Architectural, or a typed value. Set by the person.
- `context_setting`: text. Who the questions are for. Required. Up to 200 characters. Default: "High-Tech Enterprise Interview". Set by the person.
- `source_context`: text. Optional source material the questions are based on. Up to 5000 characters. Default: empty. Set by the person.
- `custom_instructions`: text. Optional. Up to 1000 characters. Default: empty. Set by the person.
- `past_questions`: text. One question per line. Up to 5000 characters. Only the last 5 lines are sent. Default: empty. Set by the person, or filled by the app for "Generate more".

**Fields inside `result`**

- `questions`: a list of questions. Each has:
  - `question_text`: text. At least 10 characters. Set by the model.
  - `focus_area`: text. 2 to 200 characters. What the question tests. Set by the model.
  - `evaluation_criteria`: text. 10 to 1500 characters, as a short Markdown list of three to six points. Set by the model.
- `status`: text. "success" for a saved set. Set by the app.

### Record 2: answers, grades and model answers

- **Key inside the session**: `practice.testing-portal.theoretical.v1.items`.
- **Written by**: the question card, on each answer change, grade, model answer and edit; and by the set view when questions no longer on screen are removed.
- **Shape**: an object. Its keys are the question texts exactly as stored. Each value may have:
  - `answer`: text. The person's written answer. Set by the person. Editing it removes `grade`.
  - `grade`: the grade object (below). Set by the grader. Removed when the answer changes.
  - `expert`: the model answer object (below). Set by the model. Kept when the answer changes.

**Fields inside `grade`** (the grader's result, `GradingResponse` in `webui/src/features/practice/grader/types/index.ts`)

- `combined_analysis`: text. Two to four sentences on what the answer says. Set by the model.
- `score`: a number from 0 to 10. Set by the model.
- `strengths`: a list of short texts (up to 10 in the schema). Set by the model.
- `weaknesses`: a list of short texts (up to 10 in the schema). Set by the model.
- `detailed_feedback`: text. How to improve, as a Markdown list. Set by the model.
- `top_fix`: text, optional. The one change that raises the score most. Set by the model.
- `improved_answer`: text, optional. A stronger version of the answer. Set by the model.
- `is_target_met`: true or false. Whether the objective was met. Set by the model.
- `status`: text. "success". Set by the app.

**Fields inside `expert`** (`AnswerResponse`, see `../expert-answer/data.md`)

- `answer_text`, `key_concepts_covered`, `follow_up_questions`, `question`, `status`: as in Expert Answer.

## Example (made-up values)

Example: one question answered and graded, with a model answer kept.

- Key: `practice.testing-portal.theoretical.v1.items`
- Value (shortened):

```text
{
  "Your team's monolith is slowing releases. How would you split it into services?": {
    "answer": "I would split by the business capability that changes most often...",
    "grade": {
      "combined_analysis": "The answer names a clear split rule and one risk.",
      "score": 7.5,
      "strengths": ["Names a split rule"],
      "weaknesses": ["Does not say who owns the shared data"],
      "detailed_feedback": "- Add an owner for each dataset.",
      "top_fix": "Say which data stays shared and who owns it.",
      "improved_answer": "Split by capability, give each service one owner...",
      "is_target_met": true,
      "status": "success"
    },
    "expert": {
      "answer_text": "Start with the boundaries...",
      "key_concepts_covered": ["Bounded context"],
      "follow_up_questions": [],
      "question": "Your team's monolith is slowing releases. How would you split it into services?",
      "status": "success"
    }
  }
}
```

- Key: `practice.testing-portal.theoretical.v1` (the set) holds the question list with `focus_area` and `evaluation_criteria` for each question.

## Not saved

- **Attached images**: held in memory only, and cleared when the page changes. The hint says "Not saved between visits."
- **Copy and Download files**: made in the browser; not written to the server.

## Lifecycle

- **Created**: the draft on the first save in a session; an answer record the first time an answer is typed; a grade or model answer when one is returned.
- **Changed**: field edits; a new set; "Generate more" (adds questions, keeps answers); typing an answer (removes the grade only).
- **Deleted**:
  - "Reset to defaults" clears the set (and so the question list) but keeps the saved answers in `items`; questions no longer on screen are removed from `items` the next time a set is shown.
  - "Clear this question set" removes the draft key.
  - Deleting the session removes its values.
- **Exported**: "Copy" and "Download" only; not stored.
- **Old records**: a draft that no longer matches the schema keeps the parts that still match (`restorePartial`). A grade saved before `top_fix` and `improved_answer` existed still shows; those parts are simply missing.
- **Retention**: kept until deleted. No time limit was found in the files read.

## Links to other apps' data

- The grade is the Performance Grader's result and follows its shape. The grader keeps its own saved data separately; see `../performance-grader/data.md`.
- Model answers are made by the Expert Answer action; this app keeps its own copy and does not read Expert Answer's past results.

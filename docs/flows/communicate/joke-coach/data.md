# Joke Coach: data

The app keeps three kinds of stored data: the saved jokes (a server file shared by all accounts, with an owner on each record), the two working states (kept in the account's server session), and a daily activity record.

## 1. Saved jokes (server file)

- **Name**: saved jokes.
- **Storage**: one JSON file named `joke-coach-saved.json` in the app data folder (`DATA_DIR`, or the `data` folder under the web app). Shape: `{ "jokes": [ ... ] }`. All accounts share this file. Each record carries its owner.
- **Owner key**: the username from `validateIdentity()`. Reads return only records whose owner matches and whose master subject is in scope.
- **Master subject key**: `masterSubjectId` is the active master subject at the time of saving. Reads filter by the person's active subject (`inMasterSubjectScope`).
- **Write frequency**: once per save and once per delete. Each write is a read-modify-write under a file lock, then an atomic write.

Fields:

- **id**: text. Meaning: the record's id (a random UUID made on the server). Required: yes. Set by: the app.
- **owner**: text. Meaning: the username who saved it. Required: yes. Set by: the app (from the session).
- **masterSubjectId**: text or empty (null). Meaning: the master subject the joke belongs to. Required: yes (the save fails without one). Set by: the app.
- **createdAt**: text (ISO time). Meaning: when it was saved. Required: yes. Set by: the app.
- **source**: one of "generate", "rewrite", "own". Meaning: where the joke came from. "rewrite" is a stronger version from a review, "own" is the person's own version, and "generate" is a joke written by the model (no button in the files read saves this value). Required: yes. Set by: the app (from the button pressed).
- **setup**: text, up to 2000 characters, trimmed, may be empty. Meaning: the set-up line of a two-part joke. Empty for "rewrite" and "own". Set by: the app (empty) or the model (generate).
- **punchline**: text, up to 2000 characters, trimmed, may be empty. Meaning: the punchline of a two-part joke. Empty for "rewrite" and "own". Set by: the app or the model.
- **joke**: text, 1 to 5000 characters, trimmed. Meaning: the joke itself, as shown in the list. Required: yes ("Nothing to save" if empty). Set by: the person or the model.

Example (made-up values, labelled "Example"):

```json
{
  "id": "3f1c0a9e-4b2d-4e7a-9f10-2a6c8d1b7e55",
  "owner": "example-user",
  "masterSubjectId": "example-subject",
  "createdAt": "2026-01-15T10:30:00.000Z",
  "source": "rewrite",
  "setup": "",
  "punchline": "",
  "joke": "Why do programmers prefer dark mode? Because light attracts bugs."
}
```

Reading the file (`saved-rules.ts`, `saved-db.ts`):

- A missing file is an empty list. A blank file is an empty list.
- A file that is not valid JSON throws "Saved jokes storage is damaged. Nothing was changed.".
- A file whose top level has no `jokes` list throws "Saved jokes storage has an unexpected shape. Nothing was changed.".
- Any other read error throws "Saved jokes could not be read. Nothing was changed.".

In each case no write happens, so a damaged file is not overwritten. Individual records are not checked field by field when the file is read. The save action checks the new record with zod before writing.

## 2. Work on a joke: saved form and last result (server session)

- **Name**: workshop state.
- **Storage**: key `practice.joke-coach.workshop.v1` in the account's server session (browser storage outside the session wrapper).
- **Owner key**: the signed-in account.
- **Write frequency**: on every change of the form, and on every review.

Form fields (`WorkshopFormValues`):

- **joke**: text, 1 to 5000 characters. Meaning: the joke in the box. Required: yes for a review. Set by: the person, or by "Try an example" and "Write me a joke".
- **audience**, **venue_type**, **improvement_goal**, **topic**, **joke_style**: text, up to 100 characters. Meaning: the choice or custom text for each. Default "random". Set by: the person.

Result fields:

- **joke**: text. Meaning: the joke text that was reviewed (the version). Set by: the app.
- **review**: the review object (see section 4 below for its fields).
- **previousScore**: number (0 to 10) or null. Meaning: the score before this review, shown as "Last version". Set by: the app.
- **history**: a list of up to 8 steps, each `{ joke, score }`. Meaning: the score trail ("Score by version"). A review of the same text replaces the last step. Set by: the app.

## 3. Practice: saved form and session (server session)

- **Name**: practice state.
- **Storage**: key `practice.joke-coach.practice.v2` in the account's server session (browser storage outside the session wrapper).
- **Owner key**: the signed-in account.
- **Write frequency**: on every form change, drill, attempt, and feedback. The draft attempt is saved as the person types.

Form fields (`PracticeCoachFormValues`):

- **session_goal**: text, 1 to 500 characters, required ("What do you want to achieve?" when empty). Meaning: what the person wants to get better at. Set by: the person. The default is "Write a tight five minutes of original material.".
- **user_joke**: text, up to 5000 characters, optional. Meaning: a joke to practise with. Set by: the person.
- **current_skill_level**, **practice_focus**: text, up to 100 characters. Default "random". Set by: the person.

Session fields:

- **exercise**: the current drill.
  - **exercise_type**: text. Meaning: the kind of exercise.
  - **exercise_instructions**: text. Meaning: how to do it.
  - **practice_joke**: text or null. Meaning: the joke to work on, if any.
  - **drill_prompt**: text. Meaning: the task for this round.
  - **success_criteria**: list of text. Meaning: what a good attempt does.
  - **next_steps**: list of text.
- **round**: number. Meaning: the round number. Set by: the app.
- **attempts**: list of attempts. Each has:
  - **round**: number.
  - **drill_prompt**: text. Meaning: the drill the attempt answered.
  - **attempt**: text, 1 to 5000 characters. Meaning: the person's writing. Set by: the person.
  - **feedback**: the feedback object (section 5 below).
- **draft**: text, optional. Meaning: the attempt being written. Set by: the person.

## 4. Review object (inside the workshop result)

- **how_it_works**: text. Meaning: why the joke does or does not work.
- **strengths**, **weaknesses**, **changes_made**, **delivery_tips**, **risks**: lists of text. Meaning: what works, what to fix, what changed in the rewrite, how to tell it, and what could go wrong in the room.
- **rewritten_joke**: text. Meaning: the stronger version.
- **backup_punchline**: text. Meaning: a line to use if the room goes silent.
- **humor_score**, **originality_score**, **delivery_score**, **overall_score**: numbers from 0 to 10. Meaning: the scores, shown with one decimal.
- **appropriateness**: one of "all-ages", "teen", "mature", "nsfw". Meaning: the audience level the joke suits.
- **predicted_response**: one of "huge-laugh", "solid-laugh", "chuckles", "polite-smile", "silence", "groan". Meaning: the likely room reaction, shown as "Likely reaction: …".

Set by: the model. The reasoning fields come first in the schema, and the scores last.

## 5. Attempt feedback object

- **strengths**, **gaps**: lists of text. Meaning: what worked, and what to fix.
- **feedback**: text. Meaning: the coach's comment on the attempt.
- **next_focus**: text. Meaning: the one thing to work on next. Used by "Next drill".
- **score**: a whole number from 0 to 10. Meaning: the score of the attempt. Shown as the round's score.

Set by: the model. Reasoning fields come first, the score last.

## 6. Daily activity record

- **Name**: activity-log entry for practice.
- **Key**: `practice:joke:<hash>`. The hash is a short (16-character) SHA-256 of the attempt's input, so no text appears in the key.
- **Fields**: source "practice", area "craft", proof "session", label "Joke delivery practice", day, and time.
- **Written by**: the feedback action, once per successful feedback call.

## Lifecycle

- **Saved jokes**:
  - Created by the save action.
  - Read by the Saved tab: newest first, filtered by owner and active master subject.
  - Deleted by the delete action (after the two-step confirm). Not undoable.
  - Never edited in place.
  - Not exported. "Copy" copies the joke text; nothing is written to a file.
- **Workshop and practice states**: replaced by each new review, drill or session. The session is replaced by a new one after a confirm. Nothing is deleted automatically.
- **Exported**: a review can be downloaded as a Markdown file from the result toolbar. The file is made in the browser and is not stored.
- **Activity records**: one per successful practice feedback call, keyed by a hash so the same input counts once.

## Links to other data

- **Master subject**: the saved-joke scope uses the active master subject chosen on the Learn page.
- **Activity log**: the practice record above is written to the shared activity log.

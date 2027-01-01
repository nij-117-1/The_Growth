# Challenges: data

This file lists every record Challenges reads or writes. The app keeps one saved draft for each skill (master subject) the person has, in the user data folder on the server. The draft holds the form, the current batch of challenges, the answers, the checks, the done marks and the minutes spent. The model calls store nothing.

## Where the data is kept

- **Storage**: one JSON file per person and skill in the user data folder (`USER_DATA_DIR`, or `DATA_DIR/user-data` by default). The file name is `challenges-<skill id>.json` inside the person's folder. Written by `webui/src/features/user-data/lib/user-data-store.ts` through `readUserData` and `writeUserData`.
- **Owner key**: the signed-in person's username, from `getCurrentIdentity()` in the server action.
- **Skill key**: the active skill's id, taken from the master subject scope (`getMasterSubjectScope`). Without an active skill, nothing is read or written.
- **Write frequency**: after each change, once the draft has loaded, after a short wait (`hooks/useChallengeGiver.ts`).
- **Loading rule**: saving starts only after a successful load, so a failed load never overwrites the stored draft.
- **Not session-based**: this app does not use the sessions store that other test-yourself tools use.

## Stored records

### Record 1: the draft

- **Key**: the whole record is one JSON document for the skill (no inner key).
- **Written by**: the form and the result, on each change (`saveChallengeDraft`).
- **Shape**: `form`, `result` (or null), and `masterSubjectId` (the skill id, added on save).

**Fields inside `form`** (`ChallengeFormValues` in `types.ts`)

- `topic`: text. "Topic or skill". Required to give challenges. Up to 200 characters. Default: empty. Set by the person (typed or an example).
- `challengeType`: one of `solve`, `build`, `debug`, `explain`. Shown as "Solve a problem", "Build something", "Find and fix a bug", "Explain it back". Default: `solve`. Set by the person.
- `skillLevel`: one of `beginner`, `intermediate`, `advanced`. Shown as "Beginner", "Intermediate", "Advanced". Default: `beginner`. Set by the person, or by the app when a harder batch is made.
- `timeMinutes`: whole number, one of 15, 30, 60 or 120. Shown as "15 min", "30 min", "1 hour", "2 hours". Default: 30. Set by the person.
- `numChallenges`: whole number from 1 to 5. Default: 3. Set by the person with the slider.
- `instructions`: text. "Instructions (optional)". Up to 1000 characters. Default: empty. Set by the person.

**Fields inside `result`** (`ChallengeResult` in `types.ts`)

- `challenges`: a list of challenges (below).
- `coachNote`: text. A short note on how to approach the batch and check one's own work. Set by the model.

**Fields inside each challenge** (`Challenge` in `types.ts`)

- `title`: text. Short name. Set by the model.
- `prompt`: text. The task, in 2 to 4 sentences, with any data or starting code. Set by the model.
- `successCriteria`: a list of short checkable statements (2 to 4 asked for). Set by the model.
- `hints`: a list of hints, gentle to specific (2 to 3 asked for). Set by the model.
- `estimatedMinutes`: a number, or null. Realistic minutes to finish, within the time limit. Set by the model.
- `kept`: true or false. Whether the person kept it. Set by the person (ticking) and by the app (when an answer is typed or a check is run).
- `done`: true or false. Set by the person on the Kept tab, and by the app when a check passes. Default: false for older drafts.
- `minutesSpent`: whole number from 0 to 1440, or null. Time the person spent. Set by the person. Default: null.
- `challengeType`: optional. The type the challenge was made for. Set by the app when the batch is made. Older drafts show the form's value.
- `skillLevel`: optional. The level the challenge was made for. Set by the app. Older drafts show the form's value.
- `answer`: text. The person's answer. Up to 6000 characters. Set by the person. Default: empty.
- `feedback`: the latest check, or null:
  - `criteria`: a list of items, each with `criterion` (text), `met` (true or false) and `comment` (text).
  - `passed`: true or false.
  - `summary`: text.
  - `nextStep`: text.

## Example (made-up values)

Example: a draft for one skill, with one challenge answered and passed, and one kept but not answered.

- Key: the file `challenges-[skill id].json` (the skill id is a made-up value here, `skill-001`).
- Value (shortened):

```text
{
  "form": {
    "topic": "SQL joins",
    "challengeType": "solve",
    "skillLevel": "beginner",
    "timeMinutes": 30,
    "numChallenges": 2,
    "instructions": ""
  },
  "result": {
    "coachNote": "Start with the smaller table. Check your join on a few rows before you count.",
    "challenges": [
      {
        "title": "Match customers to orders",
        "prompt": "Write a query that lists each customer with their number of orders.",
        "successCriteria": ["Uses LEFT JOIN", "Counts orders per customer"],
        "hints": ["Think about customers with no orders."],
        "estimatedMinutes": 15,
        "kept": true,
        "done": true,
        "minutesSpent": 20,
        "challengeType": "solve",
        "skillLevel": "beginner",
        "answer": "SELECT c.name, COUNT(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.name;",
        "feedback": {
          "criteria": [{ "criterion": "Uses LEFT JOIN", "met": true, "comment": "Yes." }],
          "passed": true,
          "summary": "Your query keeps customers with no orders.",
          "nextStep": "Try the same task with a filter."
        }
      },
      {
        "title": "Find products never sold",
        "prompt": "Write a query that lists products that have no sales.",
        "successCriteria": ["Uses an anti-join"],
        "hints": ["Look at a LEFT JOIN with a NULL check."],
        "estimatedMinutes": 20,
        "kept": true,
        "done": false,
        "minutesSpent": null,
        "challengeType": "solve",
        "skillLevel": "beginner",
        "answer": "",
        "feedback": null
      }
    ]
  },
  "masterSubjectId": "skill-001"
}
```

## Not saved

- **Copy and Download files**: made in the browser on request; not written to the server.
- **Variation seed**: sent to the model for one batch; not saved.

## Lifecycle

- **Created**: the draft on the first save for a skill (after the draft has loaded).
- **Changed**:
  - Each change to the form or the result is saved after a short wait.
  - A new batch is merged with the kept challenges: kept ones stay, unkept ones are dropped, and a new challenge with the same key as a kept one is skipped (`mergeKept` in `lib/kept.ts`).
  - Checking an answer sets its feedback, keeps it, and marks it done when it passes.
  - Typing an answer keeps the challenge.
- **Deleted**:
  - "Reset" writes the default form and a null result: it removes the batch and any ticked challenges.
  - Deleting a skill's data is not an action in this app.
- **Exported**: "Copy Markdown" and "Download .md" on the Kept tab only; not stored.
- **Old records**: a draft that does not match the current shape is normalised: text is cut to its limits; missing `done` is false; missing `feedback` is null; missing `challengeType` or `skillLevel` falls back to the form's values (`lib/normalise.ts`).
- **Retention**: kept until the person resets or removes the skill's data outside this app. No time limit was found in the files read.

## Links to other apps' data

- None. Challenges does not read or write other apps' data. Its skill is chosen on the Learn page; the Learn page's data is not read here beyond the active skill id.

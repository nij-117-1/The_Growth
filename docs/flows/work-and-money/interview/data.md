# Interview: data

## Stored records

### 1. Candidate profiles (server)

- **Name in code**: the interview profile file (`webui/src/features/practice/interview/lib/profile-db.ts`).
- **Storage**: one file for all accounts, `interview-profiles.json`, in the app data folder (`DATA_DIR`). Its content is `{ "profiles": [...] }`. Each write is under a file lock and is written atomically. A damaged file is not overwritten.
- **Owner key**: the signed-in username on each profile. Every read and write filters by it.
- **Write frequency**: on each profile save, delete, and each finished interview saved to a profile.
- **Limits**: up to 50 profiles per account; up to 20 finished interviews per profile (newest first; older ones drop off).

Fields of one profile:

- `id`: text, up to 64 characters. Set by the server on create. Required.
- `owner`: the signed-in username. Set by the server. Required.
- `name`: text, 1 to 200 characters, trimmed. Set by the person. Required. Error: "Enter a profile name".
- `experience`: text, 1 to 1,000 characters, trimmed. Set by the person. Required. Error: "Describe the experience".
- `skills`: text, 1 to 1,000 characters, trimmed. Set by the person, comma-separated. Required. Error: "List the skills".
- `createdAt` and `updatedAt`: ISO date-time text. Set by the server.
- `interviews`: list of finished interview summaries, newest first. Optional (profiles saved before this existed have none). Set by the server.

Fields of one finished interview summary (`InterviewSummarySchema`):

- `id`: text, up to 64 characters. Set to the interview's start time, so saving the same interview twice does nothing.
- `finishedAt`: text, up to 40 characters. Set to the finish time.
- `questionsAnswered`: whole number, 0 to 200.
- `maxQuestions`: whole number, 0 to 200.
- `overallScore`: number, 0 to 10.
- `trend`: one of improving, stable, declining; or empty when fewer than 6 answers.
- `strongAreas` and `weakAreas`: lists of topic texts, up to 50 each, each up to 200 characters.
- `log`: up to 200 entries; each with `question` (up to 2,000 characters), `topic` (up to 300), `difficulty` (up to 40), `score` (0 to 10), and `weaknesses` (up to 20 texts of up to 1,000 characters).

The summary does not include the candidate's answers. It includes the question text, the topic, the difficulty, the score and the weak points.

### 2. Sessions and draft values (server, with browser fallback)

- **Name in code**: a named session for the tool `practice.interview`, stored by the session store.
- **Storage**: `user-data/{username}/sessions-practice.interview.json` under the app data folder. It holds each session's name and its saved values.
- **Owner key**: the signed-in username.
- **Limits**: up to 100 sessions for this tool; up to 2 MB per saved value and 8 MB per session.
- **Values saved by this app** (keys used inside a session):
  - `practice.interview.setup.v1`: the setup form's values (the same fields as the setup, below).
  - `practice.interview.session.v2`: the running or finished interview (see below).
  - `practice.interview.profile.v1`: the id of the profile picked for the next interview.
- **Fallback**: when the server cannot be reached, the same keys are kept in this device's browser storage, with a visible notice.

Setup values (`InterviewSetupSchema`):

- `candidate_name`: text, up to 200 characters, optional.
- `candidate_experience`: text, up to 1,000 characters, required.
- `candidate_skills`: text, up to 1,000 characters, required.
- `position_role`: text, up to 300 characters, required.
- `position_company`: text, up to 300 characters, optional.
- `position_skills`: text, up to 1,000 characters, optional.
- `job_description`: text, up to 6,000 characters, optional. The pasted advert.
- `position_level`: one of the level options, required.
- `interviewer_role`: text, up to 300 characters, required.
- `interview_type`: one of the seven question types (default Technical).
- `interview_round`: text, up to 100 characters, required.
- `interview_format`: text, up to 300 characters, required.
- `max_questions`: whole number, 1 to 50.
- `duration_minutes`: whole number, 5 to 480.

Session state (in the session value): the setup; the stage (question, answer, review, progress or report); the history of questions, answers and reviews; the list of questions asked; the progress summary; the latest review; the current answer and question; the count of questions asked; the start time; the end time (when finished); the profile id; and the focus text from a weak-areas run.

### 3. Activity entry (server)

- **Name in code**: the activity log, namespace `activity-log`.
- **Storage**: `user-data/{username}/activity-log.json`.
- **Key**: `interview:{session start time}`. Label "Mock interview". Source "practice". Proof "session". Area "life".
- **Write frequency**: once per finished interview saved to a profile. Saving the same interview again replaces the entry.

### Example profile (made-up values)

```json
{
  "id": "example-profile-1",
  "owner": "example-user",
  "name": "Sam, backend track",
  "experience": "3 years backend, led a payments migration",
  "skills": "Python, AWS, Kafka",
  "createdAt": "2026-02-01T09:00:00.000Z",
  "updatedAt": "2026-02-10T18:30:00.000Z",
  "interviews": [
    {
      "id": "2026-02-10T18:00:00.000Z",
      "finishedAt": "2026-02-10T18:30:00.000Z",
      "questionsAnswered": 6,
      "maxQuestions": 6,
      "overallScore": 6.2,
      "trend": "improving",
      "strongAreas": ["Python"],
      "weakAreas": ["System design"],
      "log": [
        { "question": "Example question text", "topic": "Queues", "difficulty": "medium", "score": 5.5, "weaknesses": ["Did not name a trade-off"] }
      ]
    }
  ]
}
```

### What is not stored

- The candidate's answers are not stored on the server in the profile summary. They are kept only in the session.
- The job description is kept in the session (it is part of the setup values).
- Model outputs are not stored on the server apart from the question text and scores in the summary.

## Lifecycle

- **Created**: a profile on "Save profile" or "Save to my history". A session on "New session" or the first "Start interview".
- **Changed**: a profile on edit or a finished interview; the session on each answer, review and step.
- **Deleted**: a profile by two taps (with its history). A session by the session list's own delete. The activity entry is removed only through the activity log.
- **Exported**: the report can be copied or downloaded as text. Nothing is exported automatically.
- **Old records**: older profiles without `interviews` read as having none. Older session keys are read but the current key is `practice.interview.session.v2`.

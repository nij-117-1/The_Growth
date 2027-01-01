# Practice Log: data

## Stored records

### 1. Practice sessions

- **Name**: practice sessions.
- **Storage**: a per-user file `practice-log.json` in the user's folder under the user data folder (`USER_DATA_DIR`, default `DATA_DIR/user-data`). The file holds sessions for all subjects; reads and writes affect only the active subject's sessions.
- **Owner key**: the signed-in user's name (folder name), set on the server.
- **Subject key**: `masterSubjectId`, set from the active subject when a session is saved.
- **Limit**: up to 3000 sessions per subject.
- **Write frequency**: on save, edit, delete, and when a debrief is added.

Fields (source: `webui/src/features/practice/practice-log/types.ts` and `lib/sessions.ts`):

- `id`: text. Made on create. App.
- `masterSubjectId`: text. Active subject at creation. App.
- `date`: text, "YYYY-MM-DD", the local day practised. Not in the future. Person.
- `subject`: text, 1 to 80 characters. The skill, with an optional sub-skill after a colon. Person. Required.
- `minutes`: whole number, 1 to 600. Person types it or picks a quick value, or it comes from the timer.
- `focus`: text, up to 200 characters, optional. Person.
- `type`: one of `drill` (Drill), `free` (Sparring / free work), `study` (Study), `review` (Review). Person.
- `effort`: whole number, 1 to 10. Rate of perceived exertion. Person. Default 6 in the form.
- `feel`: whole number, 1 to 5. Poor, Meh, OK, Good, Great. Person. Default 3 in the form.
- `notes`: text, up to 1000 characters, optional. Person.
- `next`: text, up to 200 characters, optional. The one thing to work on next time. Person.
- `debrief`: optional. See 2.
- `createdAt`, `updatedAt`: times. App.

Example (made-up values, labelled Example):

```json
{
  "id": "example-session-1",
  "masterSubjectId": "example-subject",
  "date": "2027-01-01",
  "subject": "Example skill: drills",
  "minutes": 45,
  "focus": "Footwork",
  "type": "drill",
  "effort": 7,
  "feel": 4,
  "notes": "Felt steady after warm-up.",
  "next": "Keep the guard up",
  "createdAt": "2027-01-01T18:00:00.000Z",
  "updatedAt": "2027-01-01T18:00:00.000Z"
}
```

### 2. Debrief (on a session)

- **Name**: AI debrief.
- **Storage**: inside the session record, as the optional field `debrief`.
- **Write frequency**: when you press AI debrief or Redo debrief.
- **Fields**: `reflection` (text), `keep` (text), `adjust` (text), `generatedAt` (time). Written by the model.
- Marked "AI-generated" on the page.

### 3. Timer state and form draft (browser only)

- The timer's settings and run state are kept in the browser while the page is open. Nothing is saved until you press Save as session and then Save session.

### 4. Insights (computed, not stored)

- Weekly totals for the last eight weeks, current and longest streak, weekly target ratio, and the overload note. Computed on each load from the sessions.
- The weekly target is `hours per week × 60` from the subject profile (a setting stored outside this app).

## Lifecycle

- **Created**: on Save session. An Activity log entry ("Practice session", the date, and the minutes) is added at the same time (not for sessions that came from My Path).
- **Changed**: on Edit. The Activity log entry is not rewritten by an edit in this code path; not traced further.
- **Deleted**: on Delete. The Activity log entry is removed too.
- **Debrief**: added or replaced by Redo debrief.
- **Exported**: none in this app.
- **Old records**: sessions without `next` or `debrief` are valid; the fields are optional.

## Links to other apps' data

- [Activity log](../../personal/activity-log/README.md): receives a "Practice session" entry for each saved session (`source` practice, `area` craft, minutes).
- [Boxing Coach](../../wellbeing/boxing-coach/data.md): completing a Boxing Coach session can add a session to this log (see "Sessions written by Boxing Coach" below). It also adds an Activity log entry under the body area.

### Sessions written by Boxing Coach

- Written only when the active subject's name contains "box" (case-insensitive), or the subject already holds Boxing Coach progress.
- `id`: a fixed id made from the Boxing Coach plan, so a retry or double tap does not add a second entry.
- `subject`: the subject's name when it contains "box", otherwise "Boxing" (up to 80 characters).
- `minutes`: the plan's minutes. `type`: `drill`. `focus`: the block titles joined with commas (up to 200 characters).
- `effort` and `feel`: the values entered at completion. `notes`: the pain note and the completion note joined (up to 1000 characters).
- If the log already holds 3000 sessions for the subject, completion fails with "Your practice log is full for this subject. Delete old entries first."

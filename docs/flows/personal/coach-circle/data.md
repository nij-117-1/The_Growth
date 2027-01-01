# Coach circle: data

## Stored records

One file per person for coach data: **path.coach**, stored as `path.coach.json` in the person's folder in the app data folder (`DATA_DIR/user-data/<username>/`). The namespace is `PATH_NAMESPACES.coach` in `webui/src/features/path/lib/store.ts`.

- **Owner key**: the username from the session. The coach's file is keyed by the coach's own username.
- **Write frequency**: on each invite, accept, decline, end, comment, comment delete, confirm, and share-results change.
- **Two kinds of record in one file**:
  - In the **learner's** file, `grants` are the invitations the learner sent. They are the only records that give a coach access.
  - In the **coach's** file, `incoming` holds pointers to invitations received. A pointer gives no access by itself.

The whole document:

- `grants` (list): invitations this person sent. At most 30 kept (`COACH_LIMITS.kept`).
- `incoming` (list): pointers to invitations this person received. At most 100.
- `inviteTimes` (list of ISO date-times): times of recent invitations, used for the daily limit.

### Grant (an invitation, in the learner's file)

- `id` (text, required): unique id. Set by the app.
- `coach` (text, required): the coach's username. Typed by the person. Letters, numbers, dots, dashes and underscores; at most 64 characters.
- `pathId` (text, required): the path being shared. Must be one of the person's paths.
- `status` (one of `pending`, `active`, `ended`, required): `pending` waiting for the coach; `active` the coach accepted; `ended` stopped, declined or cancelled. Set by the person's and the coach's actions.
- `shareScores` (true or false, required): whether results for this path are shown to the coach. Set by the person.
- `createdAt` (text, ISO date-time, required): when the invitation was sent. Set by the app. A pending invitation older than 14 days is shown as **expired**; this is worked out when read and is not stored.
- `comments` (list, at most 100): see Comment.
- `commentTimes` (list of ISO date-times): times of comments, used for the hourly limit (20 an hour).
- `confirmed` (list): see Confirmation.

### Comment (written by the coach)

- `id` (text, required): unique id.
- `text` (text, required): at most 1000 characters, with control characters removed and spaces trimmed. Set by the coach.
- `at` (text, ISO date-time, required): when it was written.

### Confirmation (written by the coach)

- `checkpointId` (text, required): the checkpoint confirmed.
- `text` (text, at most 300 characters): the checkpoint wording the coach saw. A later rewording no longer counts as confirmed.
- `at` (text, ISO date-time, required): when it was confirmed.

### Incoming pointer (in the coach's file)

- `learner` (text, required): the username of the person who invited.
- `grantId` (text, required): the invitation in the learner's file.

## Example (made-up values)

```
Example: learner's path.coach.json
grants:
  - id: "g-7001"                      (made-up)
    coach: "example-coach"            (made-up username)
    pathId: "p-3001"
    status: "active"
    shareScores: false
    createdAt: "2026-12-10T09:00:00.000Z"
    comments:
      - id: "m-8001"
        text: "Good progress. Try two easy runs next week."   (example text)
        at: "2026-12-20T18:00:00.000Z"
    commentTimes: ["2026-12-20T18:00:00.000Z"]
    confirmed:
      - checkpointId: "c-5001"
        text: "Run three times a week for four weeks."
        at: "2026-12-21T08:00:00.000Z"
inviteTimes: ["2026-12-10T09:00:00.000Z"]
incoming: []
```

## Lifecycle

- **Created**: an invitation is created by the learner. Comments and confirmations are added later by the coach.
- **Changed**: status moves from `pending` to `active` (accept), or to `ended` (decline, stop, end, cancel). Expiry after 14 days is worked out on read.
- **Deleted**:
  - A learner can remove an ended or expired invitation from the list; its comments go with it.
  - A learner can delete one comment.
  - A learner's path deletion removes all its invitations first (see [Path map](../path-map/README.md)).
  - A coach's pointer is removed when the invitation ends or is declined.
- **Comments after ending**: when coaching ends, the comments stay with the learner's file and the coach can no longer see them (`ended` shows "They can see nothing."). They are removed when the invitation is removed from the list.
- **Exported**: the person's progress report (Markdown) is a file the person downloads; it is not stored. Whether the account export includes this file is not traced.
- **Old or damaged records**: every record is checked on read. A grant or pointer that does not parse is dropped, which denies access rather than guessing.

## Links to other apps' data

- **My Path** (`path.paths.json`, `path.scores.json`): read to show the path goal, stages, and shared results. Not written by this app.
- **Scoreboard results** are read only for the coach view, and only when `shareScores` is true. Notes are not shared.

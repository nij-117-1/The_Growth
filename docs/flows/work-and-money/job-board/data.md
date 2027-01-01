# Job board: data

## Stored records

### The career board record

- **Name in code**: namespace `career.board` (`webui/src/features/career/lib/store.ts`).
- **Storage**: one JSON file per signed-in user, at `user-data/{username}/career.board.json` under the app data folder (`DATA_DIR`, or `USER_DATA_DIR` when set). Written atomically under a file lock.
- **Owner key**: the signed-in username from `validateIdentity()`. Never taken from the browser.
- **Write frequency**: each job, skill, status, proof, application or CV save. Typical use is a handful of writes per session.
- **Shape**: one object with three parts: `targets` (jobs), `applications` and `cv`.

Fields of one job (`TargetSchema`):

- `id`: text, 1 to 64 characters. Set by the browser when the job is added. Required.
- `role`: the job title. Text up to 120 characters, trimmed. Required. Error if empty: "Name the job you want."
- `skills`: list of skills, up to 30.

Fields of one skill:

- `id`: text, 1 to 64 characters. Set by the browser when added. Required.
- `name`: text up to 120 characters. Required. Error if empty: "Give every skill a name."
- `status`: one of `show` (shown as "Can show"), `learning` (shown as "Learning"), `missing` (shown as "Missing"). Set by the person from the status menu. New skills start as `missing`.
- `proof`: text up to 120 characters. Optional, empty by default. Set by the person. Shown only when status is `show`.

Fields of one application (`ApplicationSchema`):

- `id`: text, 1 to 64 characters. Set by the browser when the form opens. Required.
- `company`: text up to 120 characters. Required. Error if empty: "Name the company."
- `role`: text up to 120 characters. Required. Error if empty: "Name the job."
- `status`: one of `saved` (Saved), `applied` (Applied), `interview` (Interview), `offer` (Offer), `closed` (Closed). Set by the person. Default Saved.
- `appliedOn`: a calendar date (YYYY-MM-DD) or empty. Set by the person. Error if not a real date: "Pick a real date."
- `followUpOn`: a calendar date or empty. Same rules as `appliedOn`.
- `asked`: notes, up to 1,500 characters. Optional. Label "Questions you remember".
- `wentWell`: notes, up to 1,500 characters. Optional. Label "What went well".
- `hard`: notes, up to 1,500 characters. Optional. Label "What was hard".

Fields of the CV part (`CvSchema`):

- `name`: text up to 120 characters. Optional.
- `contact`: text up to 120 characters. Optional. An email or phone number.
- `summary`: text up to 3,000 characters. Optional.
- `experience`: text up to 3,000 characters. Optional.
- `education`: text up to 3,000 characters. Optional.
- `include`: list of ids (up to 100) of Get known entries or achieved milestones the person ticked for the CV. Set by the person on the CV page.

Limits (`CAREER_LIMITS`): 8 jobs, 30 skills per job, 200 applications. A save past a limit returns "You can keep up to {n} {jobs or applications}. Delete one first."

### Example record

Example (made-up values):

```json
{
  "targets": [
    {
      "id": "example-job-1",
      "role": "Shop assistant",
      "skills": [
        { "id": "example-skill-1", "name": "Stock counting", "status": "show", "proof": "Weekly counts at a school shop" },
        { "id": "example-skill-2", "name": "Till training", "status": "learning", "proof": "" }
      ]
    }
  ],
  "applications": [
    {
      "id": "example-app-1",
      "company": "Greenfield Ltd",
      "role": "Shop assistant",
      "status": "applied",
      "appliedOn": "2026-03-02",
      "followUpOn": "2026-03-09",
      "asked": "",
      "wentWell": "",
      "hard": ""
    }
  ],
  "cv": { "name": "", "contact": "", "summary": "", "experience": "", "education": "", "include": [] }
}
```

### Reads from other apps

- Interview profiles (`webui/src/features/practice/interview/lib/profile-db.ts`): the board counts the interviews saved on the person's profiles. It reads only; it never writes them. See [Interview](../interview/data.md).
- Get known entries and achieved milestones: read by the CV page (not by this page). See [CV Builder](../cv-builder/data.md).

### Activity entries written by this app

- Stored in the activity log, namespace `activity-log` (`user-data/{username}/activity-log.json`).
- One entry per application that is Applied, Interview or Offer. Key: `application:{id}`. Label: "Job application". Source: tools. Day: the applied date when set, otherwise today's date as the app sees it.
- Removed when the application goes back to Saved, or is deleted.

### Stored data when the page is deleted

- Deleting a job removes it and its skills. Deleting an application removes it and its activity entry.
- Nothing is sent outside the app except the advert text to the configured model (see [architecture](architecture.md)).

## Lifecycle

- **Created**: the record appears on the first save. A missing file reads as an empty board.
- **Changed**: each save replaces the whole record under a lock. Damaged items are dropped on read and the good ones are kept; a damaged file is not overwritten (read fails and the page shows the error block).
- **Deleted**: by the person, one job or application at a time. There is no bulk delete or account-level delete in this app.
- **Exported**: no export or download in this app. The CV page has its own copy and download (see [CV Builder](../cv-builder/data.md)).
- **Old records**: fields that no longer parse are dropped on read. Nothing is migrated.

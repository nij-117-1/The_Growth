# CV Builder: data

## Stored records

### The CV part

- **Name in code**: the `cv` part of the career board record, namespace `career.board` (`webui/src/features/career/lib/store.ts`).
- **Storage**: `user-data/{username}/career.board.json` under the app data folder (`DATA_DIR`, or `USER_DATA_DIR` when set). Written atomically under a file lock. The same file holds the job board's jobs and applications (see [Job board data](../job-board/data.md)).
- **Owner key**: the signed-in username. Never taken from the browser.
- **Write frequency**: one write per "Save" press.
- **Default**: an empty CV when nothing is stored (`EMPTY_CV`).

Fields (`CvSchema`):

- `name`: text up to 120 characters, trimmed. Optional. Set by the person. Shown as the CV heading; "Your name" when empty.
- `contact`: text up to 120 characters. Optional. Set by the person. An email address or phone number.
- `summary`: text up to 3,000 characters. Optional. Set by the person. Two or three lines about the person. Shown under the heading.
- `experience`: text up to 3,000 characters. Optional. Set by the person. One line per job, volunteering or care role. Shown under "Experience".
- `education`: text up to 3,000 characters. Optional. Set by the person. One line per course or qualification. Shown under "Education and training".
- `include`: list of ids, up to 100. Set by the person by ticking work lines. Each id matches a Get known entry id or a milestone id.

The CV's skills are not stored here. They come from the job board: each skill marked Can show on any job, without repeats.

### Example record

Example (made-up values):

```json
{
  "cv": {
    "name": "Sam Example",
    "contact": "sam@example.org",
    "summary": "Stock assistant who keeps the back room tidy and the counts right.",
    "experience": "Stock assistant, Corner Shop, 2021 to 2024\nCounted stock every week and reported gaps.",
    "education": "Food hygiene level 2, 2023",
    "include": ["example-entry-1"]
  }
}
```

### Data read but not stored by this app

- **Get known entries**: from the Get known store (`user-data/{username}/path.known.json`). The CV reads the entries of the whole account. Each ticked entry becomes the line "{Kind}: {Title} ({year})" with the link in angle brackets when set. See [Get known data](../get-known/data.md).
- **Achieved milestones**: from the milestones store (`user-data/{username}/milestones.json`), for the active master subject. Only milestones with status achieved are offered; each contributes its criterion text as the line. See the milestones app.
- **Skills**: from the job board record (see [Job board data](../job-board/data.md)).

### Example work lines offered

- "Course: First aid (2024)" is the kind of line the empty-state text suggests. The example preview uses the line "Ran the Saturday stall alone". Both are display examples, not stored data.

## Lifecycle

- **Created**: on the first save. Before that the CV is empty and the preview shows the example.
- **Changed**: each save replaces the whole CV part under a lock.
- **Deleted**: clearing the fields and saving leaves an empty CV. There is no separate delete.
- **Exported**: "Download" writes `cv.md` to the device (not stored on the server). "Copy" puts the same text on the clipboard.
- **Old records**: a CV that no longer matches the schema is replaced by an empty CV on read, and the next save writes a valid one.
- **Ticked ids**: kept when the entry is deleted elsewhere; they are ignored on the page.

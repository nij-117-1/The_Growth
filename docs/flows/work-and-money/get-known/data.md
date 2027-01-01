# Get known: data

## Stored records

### 1. Entries and the one-page profile (server)

- **Name in code**: the Get known document, namespace `path.known` (`PATH_NAMESPACES.known`), read and written through `webui/src/features/path/known/lib/store.ts` on the shared user-data store.
- **Storage**: `<USER_DATA_DIR>/{username}/path.known.json`. `USER_DATA_DIR` defaults to `user-data` under `DATA_DIR` (`webui/src/features/user-data/lib/user-data-store.ts`, line 19). The file holds `{ entries: [...], profiles: [...] }`.
- **Owner key**: the signed-in username. Never taken from the browser.
- **Path key**: every entry and the profile carry `pathId`. The page shows only the active path's records.
- **Normalising**: a stored file that is missing fields or has bad records is read with defaults (`normalizeKnownDoc` in `lib/known.ts`), not rejected.
- **Write frequency**: on each entry save, entry delete and profile save.
- **Limits**: 200 entries per path; the AI reads at most 20 entries in one draft.

Fields of one entry (`EntrySchema`):

- `id`: text up to 64 characters. Set by the server. Required.
- `pathId`: text up to 64 characters. Set by the server from the active path. Required.
- `type`: one of `talk`, `article`, `competition`, `project`, `award`, `volunteering`. Set by the person. Required.
- `title`: text, 1 to 120 characters, trimmed. Set by the person. Required. Error: "Give it a title."
- `date`: a real calendar day in the form YYYY-MM-DD, from 1950-01-01, not in the future. Set by the person (defaults to today). Required. Errors: "Pick a date.", "Pick a real date.", "Pick a date after 1949.", and "Add work after it has happened. That date is in the future." (the server check).
- `link`: an http or https web address up to 500 characters, normalised, or empty. Set by the person. Error: "Use a full web address that starts with https:// or http://".
- `note`: text up to 500 characters, trimmed, optional ("your part").
- `ideaId`: text up to 64 characters. The ladder idea the entry came from, or empty. Set by the app when "I did this" is used.
- `createdAt`: text. Set by the server.

Fields of the one-page profile (`ProfileSchema`), one per path:

- `pathId`: text up to 64 characters. Set by the server from the active path.
- `name`: text up to 80 characters, trimmed, optional ("Name to show").
- `about`: text up to 1,500 characters, trimmed, optional ("About me").

### 2. Ladder ideas (fixed in code)

- The ideas are in `webui/src/features/path/known/lib/ladders.ts`, one list per pack (medicine, sport, general). Each idea has an `id`, a `reach`, a `type`, a `title` and a `how` text. They are not stored per person.
- The ladder does not change with use. "Done" is worked out from the entries' `ideaId` values.

### 3. Ticks and the AI draft (this page only)

- The ticks (which entries go on the one page) and the AI draft are held in the page while it is open. They are not saved.
- The text sent to the AI is built from the ticked entries each time a draft is asked for.

### Example entry (made-up values)

```json
{
  "id": "example-entry-1",
  "pathId": "example-path",
  "type": "talk",
  "title": "Showed my fractions method at the parents’ evening",
  "date": "2026-01-15",
  "link": "",
  "note": "Ten minutes, three handouts and questions from six parents.",
  "ideaId": "",
  "createdAt": "2026-01-16T09:00:00.000Z"
}
```

### What is not stored

- The AI drafts are not stored. Only what the person copies elsewhere leaves the page.
- The ticks and the folded state are not stored.
- The sample page is built in code and is never saved.

## Lifecycle

- **Created**: an entry on "Save" in the dialog; the profile on "Save for next time".
- **Changed**: an entry on edit; the profile on save.
- **Deleted**: an entry by two taps. The profile is replaced, not deleted, in this app. Removing a path does not delete its records in this app.
- **Exported**: the one page can be copied or downloaded as Markdown. Nothing is sent to another service.
- **Read by other apps**: the CV Builder's work evidence reads the entries (all paths, see the open question in [README](README.md)).
- **Old records**: a missing list or profile reads as empty.

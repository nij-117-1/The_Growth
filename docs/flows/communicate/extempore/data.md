# Extempore: data

The app keeps three kinds of data: stories (on the server, per account), takes (recordings and their notes, in this browser only), and the activity-log entries it writes.

## Stored records

### Stories

- Name: `story-bank`. The stories page reads this name directly (`webui/src/app/(authenticated)/communicate/extempore/page.tsx`). The story actions use a namespace constant (`NAMESPACE` in `features/practice/story-bank/actions.ts`); the value was confirmed only through the page read.
- Storage: per-user JSON under the app data folder (`DATA_DIR`), read and written with the shared user-data store (`readUserData` and `updateUserData`).
- Owner key: the identity from `validateIdentity()` on the server.
- Write frequency: when a story is added, changed, deleted, or told.
- Limit: 100 stories (`MAX_STORIES`).
- Fields:
  - `id` (text): unique id. Required. Set by the server.
  - `title` (text, 1 to 100 characters after trimming): the short name. Required. Message on empty: "Give the story a short name."
  - `scene` (text, up to 1000 characters, may be empty): where and when.
  - `problem` (text, up to 1000 characters, may be empty): what went wrong, or what the person wanted.
  - `turn` (text, up to 1000 characters, may be empty): what changed.
  - `point` (text, up to 1000 characters, may be empty): why the person tells this story.
  - `createdAt` (text, date-time): when the story was made. Required. Set by the server.
  - `told` (list): each time the story was practised or told. Each entry has `id` (text), `day` (text, calendar day), and `reaction` (text).
- A shape suggestion from the AI (`ShapeSchema`) changes only the four parts and adds a short note on what changed. It does not change the title or the telling history. The action that uses it was not read; see open questions.

### Takes (this browser only)

- Storage: IndexedDB database `studio-takes` (version 1), with records separated by signed-in user. The key used for Extempore is `extempore:` followed by the user name; the older Speech Rehearsal key is `speech:` followed by the user name. Source: `features/gym/studio/lib/takes.ts` and `features/practice/extempore/lib/take.ts`.
- Owner key: the signed-in user (the key prefix includes the user name; it is not sent to the server).
- Write frequency: when a take is finished, and when its self-rating or AI rating changes.
- Fields:
  - `id` (text): the take id.
  - `owner` (text): the signed-in user.
  - `at` (date-time text): when the take was recorded.
  - `blob` (audio): the recording.
  - `topic` (text): the topic said aloud, or "Opening drill: ..." for an older drill take.
  - `source` (one of `ai`, `own`, `story`): where the topic came from.
  - `seconds` (number): spoken length in seconds.
  - `targetSeconds` (number): the length the person set.
  - `prepSeconds` (number): preparation time.
  - `pauses` (list of numbers, or null): pauses of 2 seconds or more, in seconds. Null when the browser could not measure them.
  - `transcript` (text, optional): the typed or transcribed words.
  - `self` (object, optional): `scores` (the four criteria, each 1 to 5, may be partial) and `note` (text).
  - `ai` (object, optional): `rating` (see below), `ratedAt` (date-time text), and `basis` (the transcript the rating was based on, so an edit marks the rating out of date).
  - `legacy` (true, optional): set for takes converted from the old Speech Rehearsal.
- Topic object (in the topic step): `text`, `source` (`ai`, `own` or `story`), optional `angle` (one line), and optional `storyId`.

### AI rating (returned, not stored on its own)

- Fields: `point_reasoning`, `structure_reasoning`, `delivery_reasoning`, `time_reasoning` (each text, 1 to 300 characters), `point_score`, `structure_score`, `delivery_score`, `time_score` (each whole number from 1 to 5), `strongest` (text, up to 200 characters), and `next_step` (text, up to 200 characters).
- Stored inside the take's `ai` field when the person keeps it.

### Activity-log entry

- Written once per finished take.
- Key: `practice:extempore:` followed by the take id (a UUID).
- Source "practice", area "craft", proof "session", label "Extempore take". No audio or text is sent.

## Example (made-up values, for illustration only)

Example story record:

- `id`: "story-example-1"
- `title`: "Example: the card machine"
- `scene`: "Monday, 8am, the shop's card machine stops."
- `problem`: "Twenty people were waiting and nobody carried cash."
- `turn`: "A regular offered to keep a list so people could pay later."
- `point`: "People help more than we expect when we ask."
- `createdAt`: "2027-01-01T08:00:00.000Z"
- `told`: []

## Lifecycle

- Created: a story when the person saves the story form; a take when a recording is finished.
- Changed: a story when edited; a take's self-rating, transcript, and AI rating when the person changes them.
- Deleted: a story when the person deletes it (the topic is cleared if it was being practised); a take when the person deletes it in the browser.
- Exported: no export was read in the files.
- Old records: takes from the old Speech Rehearsal are converted when read (`fromLegacy`) and marked `legacy`. Stories that do not match the schema are dropped when read (`readStories`).

## Links to other apps' data

- Reads and writes the `story-bank` namespace, which the old Story Bank page also used (that page now redirects here).
- Reads the older Speech Rehearsal takes (`speech:` key) so they appear here.

# Daily Language Lesson: data

All stored data is per user. Files live in the app data folder (`DATA_DIR`, with the user data store inside it). The file for each store is named after its namespace, and each user has a folder of their own.

## 1. Session in the browser (not on the server)

- **Name**: today's session (`TodaySession`).
- **Storage**: browser localStorage.
- **Key**: `linguistic-today:v1:<profile id>:<target language>`. The profile id and language come from the saved pair.
- **Owner**: the browser that is used.
- **Write frequency**: each step change, each phrase fetch, each scene answer.

Fields (`SessionSchema` in `lib/session.ts`):

- **startedAt**: text, ISO time the session began. Set by the page's server time. Meaning: when this session started. Required.
- **placeId**: text, one of the twelve place ids. Required.
- **step**: one of `review`, `learn`, `scene`, `done`. Required. Meaning: which step the learner is on.
- **reviewed**: whole number, 0 or more. Meaning: how many saved words were answered in this session. Set by the app.
- **lesson**: the lesson object, or null. Optional. Meaning: the phrases for this place.
- **opening**: the scene opening, or null. Optional. Meaning: the setting and first line.
- **turns**: list of up to three items. Each item: **learner** (text, the learner's answer), **reply** (feedback object with assessment, is_correct, correction, correction_reading, and line). Required (may be empty).
- **recorded**: true or false. Meaning: whether the practice was saved. Set by the app.

Example (made-up values, Example):

```
startedAt: "2027-01-01T09:00:00.000Z"
placeId: "cafe"
step: "learn"
reviewed: 2
lesson: { intro: "...", phrases: [ ... three items ... ] }
opening: null
turns: []
recorded: false
```

Lifecycle: created by "Start today's session"; changed at each step; deleted by "Start another session" (set to null). A session older than 18 hours is ignored on the next visit and a new one starts.

## 2. Saved lesson (server, `linguistic-today`)

- **Name**: generated lesson cache.
- **Storage**: user data store, file `linguistic-today`.
- **Owner key**: the signed-in user, then a key built from target language, native language, level, goal and place id (all lower-cased and trimmed).
- **Write frequency**: once per place per pair, level and goal (later visits read it).
- **Limit**: 100 entries; the oldest are dropped.

Fields (`LessonSchema`):

- **intro**: text, one or two sentences in the native language on when these phrases help. Required. Set by the model.
- **phrases**: list of three to five items. Each item: **phrase** (text, in the target language), **reading** (text, romanized; empty for Latin script), **meaning** (text, in the native language). Required. Set by the model.

Lifecycle: created on the first lesson for a place; kept until the limit drops it. The "Show me the phrases" button reads it back.

## 3. Mistakes (server, `linguistic-memory`)

- **Name**: learner memory, mistakes list.
- **Storage**: user data store, file `linguistic-memory`.
- **Owner**: the signed-in user, for the chosen target language.
- **Write frequency**: when a scene answer is judged wrong.
- **Limit**: 200 entries, newest first.

Fields (`MistakeSchema`):

- **language**: text, 1 to 100 characters. Set by the app (target language).
- **wrong**: text, up to 500 characters. What the learner wrote. Set by the learner.
- **right**: text, 1 to 500 characters. The correction. Set by the model.
- **note**: text, up to 500 characters. Short feedback in the native language. Set by the model.
- **activity**: text, 1 to 40 characters. Here: `trainer`. Set by the app.
- **count**: whole number, 1 or more. How often the same correction was made. Set by the app.
- **lastAt**: text, ISO time. Set by the app.

Example (made-up values, Example):

```
language: "French"
wrong: "Je veux un café s'il vous plait"
right: "Je voudrais un café, s'il vous plaît."
note: "Polite form is better in a café."
activity: "trainer"
count: 1
lastAt: "2027-01-01T09:05:00.000Z"
```

Lifecycle: added on a wrong scene answer; same correction again raises `count`; the list keeps the newest 200.

## 4. My Words entries (server, `linguistic-words`)

- **Name**: saved words, with the correction added as a word.
- **Storage**: user data store, file `linguistic-words`.
- **Write frequency**: one per wrong scene answer (the correction is added once; the same correction is not added twice).
- Fields: see `../my-words/data.md`. For corrections, `source` is `mistake` and `meaning` is the note or the correction.

## 5. Practice record (server, `linguistic-memory`)

- **Name**: practice list.
- **Storage**: same file as mistakes (`linguistic-memory`), list `practice`.
- **Write frequency**: once when the session reaches done with something practised.
- **Limit**: 300 entries.

Fields (`PracticeEntrySchema`):

- **language**: text. Set by the app.
- **activity**: text. Here: `trainer`.
- **topic**: text, up to 200 characters. Here: the place id.
- **times**: whole number, 1 or more. How many times. Set by the app.
- **lastAt**: text, ISO time. Set by the app.

## 6. Activity log entry (server, `activity-log`)

- **Name**: activity log, used by the progress views.
- **Storage**: user data store, file `activity-log`.
- **Key**: `linguistic:trainer:<short hash of place id>:<date>`. The same place on the same day counts once.
- **Fields written**: source `linguistic`, area `language`, proof `session`, label **Today's Session**, plus day and time.
- The label is a fixed name, never the learner's text.

## Links to other apps' data

- Reads saved words for the due list: My Words (`../my-words/data.md`).
- Reads the practice list for "places covered" and the next place: shared with Everyday Phrases (`../everyday-phrases/data.md`).

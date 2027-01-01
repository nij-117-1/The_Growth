# Numbers by Ear: data

Every stored record this app reads or writes. Each learner's records are JSON files in the app data folder, one file per record group, in a folder named for the learner. The folder is `user-data` inside the app data folder (`DATA_DIR`), or the folder named by the `USER_DATA_DIR` variable if it is set. The learner's folder name is their account name from the server session. Only letters, digits, underscore, dot and hyphen are allowed in that name (1 to 64 characters).

Writes are made under a file lock and saved through a temporary file, so two quick saves cannot overwrite each other.

## Records at a glance

- **Language pair** (read only): file `language-profiles.json`, owned by the language-profiles feature.
- **Saved reference** (read and written): file `linguistic-numbers.json`.
- **Learner memory** (written): file `linguistic-memory.json`, shared by the Linguistic tools. This app writes the mistakes list and the practice list.
- **Activity log entry** (written): one entry per finished round, in the activity-log store.

Not stored by this app: the values made for each question, the round's results while it is on screen, and the audio.

## 1. Language pair (read only)

- **Storage**: file `language-profiles.json` in the learner's folder. Read through the language-profiles store (`webui/src/features/linguistic/language-profiles/lib/profiles-store.ts`).
- **Owner key**: the learner's account name from the server session.
- **Set by**: the learner, on the Linguistic page. This app only reads it.
- **Write frequency**: this app never writes it.

Fields this app reads (from `webui/src/features/linguistic/language-profiles/types.ts`):

- **nativeLanguage**: type string. The learner's own language, for example "English". Required in a profile. Set by the learner. Used for the reference's explanations.
- **targetLanguage**: type string. The language being learned, for example "Japanese". Required. Set by the learner. Used to make the speech tag and to key the saved reference.
- **level**: type one of "A1", "A2", "B1", "B2", "C1", "C2". Optional; missing means the app uses A1. Set by the learner. Sets the range of numbers and whether years and cents appear.
- **goal**: type string. Optional. Why the learner is learning, in their own words. Set by the learner. Sent to the model in the reference. If missing, "Everyday life" is sent.
- **chosen** (in the saved state, not per profile): type boolean. True once the learner has picked a pair. The drill is hidden until it is true.

## 2. Saved reference

- **Storage**: file `linguistic-numbers.json` (the namespace is `linguistic-numbers`). Written by the shared cache (`webui/src/features/linguistic/shared/cache.ts`).
- **Owner key**: the learner's account name. Inside the file, each entry is keyed by a text key made from three values, lowercased and trimmed: target language, native language and level. Example key shape: a JSON text of a three-item array.
- **Set by**: the app, from the model's answer. The learner sets it only by clicking **Show the reference** or **Regenerate**.
- **Write frequency**: once each time the reference is generated. **Regenerate** replaces the entry. Reading the saved reference happens each time the learner presses **Show the reference**.
- **Limit**: 100 entries per learner file. The oldest entry is removed when a new one would pass the limit.

Stored value (the reference) has this shape (from `webui/src/features/linguistic/numbers/lib/prompt.ts`):

- **sections**: type array. Each section has:
  - **title**: type string. Heading of the section, in the native language, for example a heading about counting.
  - **explanation**: type string. The rule in one to three sentences, in the native language.
  - **examples**: type array. Each example has:
    - **written**: type string. The digits, for example "300" or "4:30".
    - **words**: type string. The same in the target language's words and script.
    - **reading**: type string. Romanised reading. Empty for Latin scripts.

The model returns this shape through a forced tool call, so a saved value has these fields. A damaged saved value is ignored and the reference is generated again.

## 3. Learner memory: mistakes and practice

- **Storage**: file `linguistic-memory.json` (namespace `linguistic-memory`). Written by the memory store (`webui/src/features/linguistic/memory/store.ts`). The file holds one object with two lists: **mistakes** and **practice**.
- **Owner key**: the learner's account name. The target language is read from the saved pair on the server, not from the browser.
- **Set by**: the app, when the learner checks a wrong answer (mistakes) or finishes a round (practice).
- **Write frequency**: one write per wrong answer, and one write per finished round.
- **Sharing**: the same file is used by other Linguistic tools. The two lists hold entries from all of them. This page adds only its own entries.

### Mistake entry (the "mistakes" list)

Fields from `webui/src/features/linguistic/memory/types.ts`:

- **language**: type string, 1 to 100 characters. The target language name, taken from the saved pair. Required. Set by the app.
- **wrong**: type string, up to 500 characters. What the learner typed, trimmed. May be empty. Set by the learner's typing, saved by the app.
- **right**: type string, 1 to 500 characters. The correct answer as written in the target language, for example "3:30 PM". Required. Set by the app.
- **note**: type string, up to 500 characters. A short note in this app's form: "Heard in {language} ({kind})", for example "Heard in English (time)". Set by the app.
- **activity**: type string, 1 to 40 characters. The tool that saw the mistake. For this app it is "numbers". Set by the app.
- **count**: type whole number, 1 or more. How many times this correct answer has been missed. Set by the app.
- **lastAt**: type text holding a date and time (ISO format). When the last miss happened. Set by the app.

Rules:

- The list is newest first, and holds at most 200 entries in total across all languages and tools.
- A miss with the same language and the same correct answer (ignoring case and spaces) replaces the old entry and adds one to **count**. The newest **wrong**, **note** and **lastAt** are kept.
- Numbers mistakes are not added to **My Words**. The code skips the save for the "numbers" activity.

### Practice entry (the "practice" list)

Fields from the same file:

- **language**: type string, 1 to 100 characters. The target language name. Required. Set by the app.
- **activity**: type string, 1 to 40 characters. "numbers" for this app. Set by the app.
- **topic**: type string, up to 200 characters. One of the five modes: "number", "price", "time", "date" or "phone". Required (may be empty in the schema, but this app always sends a mode). Set by the app, from the learner's mode button.
- **times**: type whole number, 1 or more. How many finished rounds match this mode and language. Set by the app.
- **lastAt**: type text holding a date and time (ISO format). When the last round of this kind finished. Set by the app.

Rules:

- The list is newest first, and holds at most 300 entries in total.
- A finished round with the same language, activity and topic adds one to **times**.

## 4. Activity log entry

- **Storage**: the activity-log store (`webui/src/features/activity-log/lib/store.ts`, not read for this doc). One entry is added each time a round finishes.
- **Owner key**: the learner's account name.
- **Set by**: the app.
- **Write frequency**: once per finished round.

Fields written (from `webui/src/features/practice/communication/log.ts`):

- **key**: type string. Made as `linguistic:numbers:`, then a 16-character hash of the mode name, then the day. The hash hides the mode name, so the mode is not readable from the key.
- **day**: type string. The day the round finished, in the app's day format.
- **at**: type text holding a date and time (ISO format). When the round finished.
- **source**: fixed value "linguistic".
- **area**: fixed value "language".
- **proof**: fixed value "session".
- **label**: fixed text "Numbers and Time".

Because the key includes the mode and the day, two rounds in the same mode on the same day produce the same key. Whether the activity log then counts them once depends on `recordActivity`, which was not read. The learner's practice count in learner memory still goes up with each round.

## Example records (made-up values)

Example, one mistake entry in the learner memory file:

```json
{
  "language": "English",
  "wrong": "3:45",
  "right": "3:30 PM",
  "note": "Heard in English (time)",
  "activity": "numbers",
  "count": 2,
  "lastAt": "2027-01-01T10:15:00.000Z"
}
```

Example, one practice entry in the same file:

```json
{
  "language": "English",
  "activity": "numbers",
  "topic": "time",
  "times": 3,
  "lastAt": "2027-01-01T10:40:00.000Z"
}
```

Example, one saved reference entry (the key and the first example only):

```json
{
  "key": "[\"english\",\"english\",\"a1\"]",
  "value": {
    "sections": [
      {
        "title": "Time",
        "explanation": "Say the hour, then the minutes.",
        "examples": [
          { "written": "3:30", "words": "three thirty", "reading": "" }
        ]
      }
    ]
  }
}
```

## Lifecycle

- **Created**:
  - The learner's mistakes and practice lists appear on the first wrong answer or finished round.
  - The saved reference appears on the first **Show the reference** click that succeeds.
  - The activity log entry appears when a round finishes.
- **Changed**:
  - A repeated mistake adds one to **count** and replaces the newest details.
  - A repeated round adds one to **times**.
  - **Regenerate** replaces the saved reference for that key.
- **Deleted**:
  - This app never deletes a record.
  - Records are removed only by the limits: the oldest mistake beyond 200, the oldest practice beyond 300, and the oldest reference beyond 100 entries.
  - Deleting a learner's account or its folder is not in this app (not checked).
- **Exported**: this app has no export. The Linguistic memory view, if it shows these lists, was not read.
- **Old or damaged records**:
  - Damaged entries in the mistakes and practice lists are dropped when read. The file is not repaired.
  - A damaged entry in the saved reference is ignored and generated again.
  - A whole file that is not valid JSON: the reading code throws (`readUserData` rethrows anything other than a missing file). For the reference this gives the generic message "Something went wrong. Please try again." For the memory saves, the save fails and the error is not shown, because saves run in the background. The exact behaviour of the write path (`json-file.ts`) was not read.

## Links to other apps' data

- **Language pair**: read from the language-profiles data. The Linguistic page writes it.
- **Learner memory**: shared with the other Linguistic tools. The same mistakes list is shown to the learner by those tools.
- **Activity log**: the same log the dashboard reads.
- **My Words**: not written by this app for numbers.

# Fill in the Blank: data

This file lists every record this app reads or writes. For the screens that use them, see [flow.md](flow.md). Three stores are written, and two are read.

- **The draft** is kept in this browser only (written and read by the page).
- **Learner memory** and **My Words** are kept on the server, in the app data folder, per signed-in user (written by the page through server actions).
- **The language profile** is read only. Its fields are listed for reference.

The app data folder is set with `DATA_DIR` (default `data`, resolved from the folder the web app runs in). The user data folder is `user-data` inside the app data folder, unless `USER_DATA_DIR` is set, in which case that path is used instead. Each signed-in user has one folder there, named for their username, with one JSON file per store. These stores are files, not database tables.

## Store 1: the draft (this browser)

- **Name and storage**: the key `linguistic.language-tester.fib.v1` in this browser's local storage, written through `deviceStorage` (`webui/src/features/sessions/lib/session-storage.ts`). The page is not inside `ToolSessions`, and the linguistic layout has no subject scope provider, so the key has no suffix.
- **Owner key**: none. The key does not contain the username, so anyone using the same browser sees the same draft. See Open questions in [README.md](README.md).
- **Write frequency**: on every change to the form (debounced by 300 ms), on every answer typed, and on every new set, check, hint, or reveal.
- **Written by**: `usePersistedForm` (`webui/src/features/learning/explainer/hooks/usePersistedForm.ts`), through `useTester`.

The value is a JSON object with three parts:

- **form**: the settings. Fields are listed below as the form values (`FibFormValues`, `webui/src/features/linguistic/language-tester/types/index.ts`).
- **result**: the last set, or `null`. Fields are listed below as the result (`FibResult`).
- **savedAt**: the time of the last save, as an ISO timestamp text. Optional. Set by the app.

### Form fields

- **level**: text, one of `A1`, `A2`, `B1`, `B2`, `C1`, `C2`. Required. Default `B1`, or the level saved on the language profile when one is set. Set by the person, and by the app when the saved profile level changes (`useFollowLevel`).
- **num_questions**: whole number, 1 to 10. Required. Default 5. Set by the person (Questions slider).
- **scenario**: text, 1 to 500 characters after trimming. Required. Either one of the situation presets or the value `random`. When it is `random`, the server sends the model a note asking it to choose a realistic everyday scenario. Set by the person.
- **user_details**: text, 1 to 500 characters after trimming. Required. Either one of the "About you" presets or `random`. Set by the person.
- **custom_instructions**: text, up to 1000 characters after trimming. Optional. Default empty. Set by the person (Focus). Sent to the model as written.

### Result fields

- **id**: text. Optional. The seed for the set, made by the server per generation. Set by the app.
- **pair**: object with `native` (text) and `target` (text). Optional. The native and target languages the set was written for. Set by the server from the saved profile.
- **level**: a CEFR level (as for the form). Optional. The level the set was written at. Set by the app from the form.
- **questions**: list of at least one question. Set by the model and checked by the server. Its length equals the number of questions asked for.
- **progress**: object keyed by the sentence position as text (`"0"`, `"1"`, and so on). Optional. Each value is an answer record (below). Set by the person's typing and by the app's grading.

Each question (`FibQuestion`):

- **sentence**: text, 5 to 500 characters from the model. Contains a gap written as three or more underscores. Shown with the gap filled in when the sentence is done.
- **correct_word**: text, 1 to 200 characters from the model. The missing word or phrase.
- **hint**: text, up to 300 characters from the model. Default empty. A clue that must not contain the missing word.
- **context_clue**: text, up to 500 characters from the model. Default empty. A translation of the sentence into the learner's native language.

Each answer record (`FibAnswer`):

- **answer**: text. Required (may be empty). The text the person has typed. Set by the person.
- **evaluation**: optional grade record (below). Set by the app for an exact match, or from the server's grade.
- **revealed**: boolean. Optional. `true` after Show answer. Set by the person.

Each grade record (`Evaluation`):

- **is_correct**: boolean. Required. `true` for an exact match, or when the server's status is `correct`.
- **status**: text. Required. `correct` for an exact match. From the server, one of `correct`, `typo`, or `incorrect`.
- **feedback**: text. Default empty. The model's explanation, in the native language. Empty for an exact match.
- **improvement_tip**: text or `null`. Default `null`. A grammar tip for this error, or `null`.

### Example (made-up values)

Example draft in this browser:

```json
{
  "form": {
    "level": "B1",
    "num_questions": 2,
    "scenario": "At the pharmacy",
    "user_details": "A nurse",
    "custom_instructions": ""
  },
  "result": {
    "id": "example-seed-0001",
    "pair": { "native": "English", "target": "Spanish" },
    "level": "B1",
    "questions": [
      {
        "sentence": "Necesito ____ para el dolor de cabeza.",
        "correct_word": "algo",
        "hint": "Something you take for a headache.",
        "context_clue": "I need something for the headache."
      }
    ],
    "progress": {
      "0": {
        "answer": "medicina",
        "evaluation": {
          "is_correct": false,
          "status": "incorrect",
          "feedback": "Medicina is a noun for medicine, not the word here.",
          "improvement_tip": null
        }
      }
    }
  },
  "savedAt": "2027-01-01T09:00:00.000Z"
}
```

The example is invented. The pair is "English" and "Spanish" only to show the shape.

## Store 2: learner memory (server, per user)

- **Name and storage**: namespace `linguistic-memory`, so the file is `linguistic-memory.json` in the user's folder in the user data folder.
- **Owner key**: the signed-in user's username, from `getCurrentIdentity()` in the server code (`webui/src/features/linguistic/memory/store.ts`). The browser never sends it.
- **Inner key**: the mistake list is filtered by the target language when read.
- **Write frequency**: at most once per wrong grade that is saved. See the rule in [flow.md](flow.md).
- **Written by**: `recordMistakeAction` (`webui/src/features/linguistic/memory/actions.ts`) → `recordMistake` → `addMistake` (`webui/src/features/linguistic/memory/memory.ts`).

The file holds two lists: `mistakes` and `practice`. This page writes only `mistakes`. The `practice` list belongs to other tools.

Each mistake record (`Mistake`):

- **language**: text, 1 to 100 characters. Required. The target language from the saved profile on the server when the mistake is saved.
- **wrong**: text, up to 500 characters. Required (may be empty in the schema). The sentence with the person's typed answer in the gap.
- **right**: text, 1 to 500 characters. Required. The sentence with the correct word in the gap.
- **note**: text, up to 500 characters. Required (may be empty). The context clue, which is the translation into the native language.
- **activity**: text, 1 to 40 characters. Required. Set to `language-tester` by this page.
- **count**: whole number, 1 or more. Required. The number of times this correction has been saved. It rises each time the same language and correct sentence are saved again (comparison ignores case and surrounding spaces).
- **lastAt**: ISO timestamp text. Required. The time of the last save.

The list is newest first, and holds at most 200 mistakes (`MISTAKES_MAX`). Older entries are dropped from the end when the list is full.

### Example (made-up values)

```json
{
  "language": "Spanish",
  "wrong": "Necesito medicina para el dolor de cabeza.",
  "right": "Necesito algo para el dolor de cabeza.",
  "note": "I need something for the headache.",
  "activity": "language-tester",
  "count": 2,
  "lastAt": "2027-01-01T09:05:00.000Z"
}
```

## Store 3: My Words (server, per user)

- **Name and storage**: namespace `linguistic-words`, so the file is `linguistic-words.json` in the user's folder in the user data folder.
- **Owner key**: the signed-in user's username, from `getCurrentIdentity()` (`webui/src/features/linguistic/words/lib/words-store.ts`).
- **Write frequency**: when a mistake is saved and the sentence is not already in the list.
- **Written by**: `recordMistake` in `webui/src/features/linguistic/memory/store.ts` → `updateWordsForCurrentUser` → `addWords` (`webui/src/features/linguistic/words/lib/words.ts`).

Each saved word (`SavedWord`) has these fields. The first six come from the mistake, and the rest are set when the word is added:

- **language**: text, 1 to 100 characters. The target language from the saved profile.
- **text**: text, 1 to 500 characters. The corrected sentence (the `right` of the mistake), with the correct word in place.
- **meaning**: text, 1 to 1000 characters. The context clue, or the corrected sentence if the clue is empty.
- **source**: text, always `mistake` for this page. One of the allowed sources.
- **id**: text. A random id made when the word is added.
- **box**: whole number, 0 or more. Starts at 0. The review box the review schedule moves.
- **dueAt**: ISO timestamp text. Starts at the time it was added, so it is due at once.
- **timesAsked**: whole number, 0 or more. Starts at 0.
- **timesCorrect**: whole number, 0 or more. Starts at 0.
- **lastAskedAt**: ISO timestamp text or `null`. Starts as `null`.
- **createdAt**: ISO timestamp text. The time it was added.

This page does not set the optional fields `reading`, `example`, or `lesson`.

Rules:

- A word already saved for the same language and text (ignoring case and spacing) is not added again, and keeps its review history.
- The list holds up to 2000 words (`WORDS_MAX`). When full, adding throws "You can keep up to 2000 words. Remove some you know well first." The memory record is saved before this step, so the mistake is kept. This page ignores the message (see Open questions in [README.md](README.md)).

### Example (made-up values)

```json
{
  "language": "Spanish",
  "text": "Necesito algo para el dolor de cabeza.",
  "meaning": "I need something for the headache.",
  "source": "mistake",
  "id": "example-word-0001",
  "box": 0,
  "dueAt": "2027-01-01T09:05:00.000Z",
  "timesAsked": 0,
  "timesCorrect": 0,
  "lastAskedAt": null,
  "createdAt": "2027-01-01T09:05:00.000Z"
}
```

## Store 4 (read only): the language profile

The page does not write this. It reads the saved profile through the Linguistic layout and `getChosenLanguagePairForCurrentUser()`.

- **Name and storage**: namespace `language-profiles` (`webui/src/features/linguistic/language-profiles/lib/profiles-store.ts`), so the file is `language-profiles.json` in the user's folder.
- **Fields this page uses**:
  - **nativeLanguage**: text. The language explanations are written in.
  - **targetLanguage**: text. The language being learned.
  - **level**: a CEFR level, optional. The level the form starts at and the level the grader uses.
  - **goal**: text, up to 200 characters, optional. The learner's reason for learning. Sent to the model when generating sentences.
  - **chosen**: boolean. `true` once a pair has been chosen.
- **Browser marker**: `linguistic.level-applied.fib` in this browser's local storage. Holds the level last applied to this form, so a different level picked in the form stays picked. Written by `useFollowLevel`.

## Lifecycle

- **Draft**: created on the first change to the form or the first set. Each change and each answer replaces the stored value. Clear saved draft removes the key. Reset to defaults keeps the key and writes the form defaults with no set. A stored draft that does not match the schema keeps its usable fields and drops the rest. A stored set that fails the result schema is not shown. No older key is migrated; the suffix `.v1` marks the version.
- **Learner memory**: created on the first saved mistake. Each save adds a record or raises a count. The list is capped at 200 and the oldest entries are dropped. No delete path for mistakes was found in the linguistic folder (by searching for clear and delete functions), so removal is not available here.
- **My Words**: created on the first saved word. Capped at 2000. Review changes it, on the My Words page, not on this page.
- **Exports**: Copy and Download send the set and its answer key as Markdown from the browser. Nothing is written to the server. Progress is not included.
- **Deletion on the server**: this page deletes nothing.
- **Old records**: the mistake and word records hold a `language` field, so records from other target languages stay in the file and are filtered out when read for one language.

## Links to other apps' data

- **Language profile**: read for the pair and level. Written by the language profile page.
- **Learner memory**: written here. Read by other learning tools, including today's session and the assistant (found by searching for mistake reads in the linguistic folder).
- **My Words**: written here. Read and reviewed by the My Words tool.

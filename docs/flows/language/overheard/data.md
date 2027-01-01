# Overheard: data

This app stores data in four places. Two are per user on the server, and two are in the browser.

## 1. Saved form and last scene (browser)

- **Name and storage**: the key `linguistic.overheard.v1` in this browser's local storage (`webui/src/features/linguistic/overheard/components/OverheardPage.tsx` line 32). The storage is reached through the shared persistence hook (`webui/src/features/learning/explainer/hooks/usePersistedForm.ts`). It is not inside a server session, because the page is not wrapped in a session provider (see the README open questions).
- **Owner key**: none. The key is per browser, not per user. Another person using the same browser sees the same draft.
- **Write frequency**: on each change to the place setting, saved about 300 ms later. The last scene is saved once per successful run.

Stored shape (the wrapper written by the hook)

- `form`: object. Holds the form values.
- `result`: object or null. The last scene, as described below.
- `savedAt`: text (optional). The time of the save, as an ISO date-time string.

### Field: form.setting

- **Type**: text.
- **Meaning to the person**: the place chosen on the chips.
- **Required**: yes (the form rejects an empty value).
- **Allowed values**: `random` (shown as "Any place"), or one of the twelve place ids: `greetings`, `home`, `street`, `transport`, `cafe`, `shop`, `pharmacy`, `work`, `bank`, `phone`, `housing`, `emergency`. Source: `webui/src/features/linguistic/overheard/lib/schema.ts` and `webui/src/features/linguistic/shared/places.ts`.
- **Who sets it**: the person, with the place chips. The default is `random`.

### Field: result (the last scene)

This is the saved scene. It is the model's answer plus a few fields added by the server. The two fields `correct_answer` and `wrong_answers` are removed before saving. Source: `OverheardResultSchema` in `webui/src/features/linguistic/overheard/lib/schema.ts`.

- **id**: text. A random id made on the server when the scene is created. It is used as the page's key for the scene. Required.
- **place**: text. One of the place ids above. Set by the server (the place the scene was made for). Required.
- **target_language**: text. The language of the scene, from the chosen pair when the scene was made. Set by the server. Required. Used to hide a scene whose language no longer matches the current pair.
- **lines**: list of at least one item. The scene, set by the model. Each item has:
  - **speaker**: text. Who speaks, in the native language, for example "Announcer" or "Shop assistant" (the model is asked for this; the schema has no fixed list).
  - **text**: text, at least one character. What is said, in the target language.
  - **reading**: text. A romanised reading. Empty for Latin scripts (model instruction; not enforced).
  - **translation**: text. The line in the native language.
- **question**: text. A question in the native language about what the learner should do. Set by the model.
- **options**: list of at least two texts. The answer options, shuffled. Set by the server from the correct and wrong actions (at most four, no duplicates).
- **answer**: text. The correct option. It is one of the `options`. Set by the server.
- **key_phrase**: text, at least one character. The target-language phrase that decides the answer. Set by the model.
- **key_phrase_reading**: text. Romanised reading of `key_phrase`. Empty for Latin scripts (model instruction).
- **key_phrase_meaning**: text. What `key_phrase` means, in the native language. Set by the model.
- **explanation**: text. Why the right answer is right, one or two sentences, in the native language. Set by the model.

Not saved: `correct_answer` and `wrong_answers` (the model's answer fields, removed by the server action). They are used only to build `options` and `answer`.

Note: the saved scene therefore holds the correct option and the scene text in the browser before the learner answers. The page hides them on screen until an answer (see the README open questions).

## 2. Learner memory (server, per user)

- **Name and storage**: the namespace `linguistic-memory`, stored as a JSON file in a `user-data` folder inside the app data folder (`DATA_DIR`). The environment variable `USER_DATA_DIR`, if set, replaces that folder (`webui/src/features/user-data/lib/user-data-store.ts` lines 7–8 and 18–19). Each user has their own file.
- **Owner key**: the signed-in username, from `getCurrentIdentity()` in `webui/src/features/linguistic/memory/store.ts`.
- **Language scope**: entries are saved with the learner's chosen target language. Reading is filtered to that language.
- **Write frequency**: on each answer (one practice entry each time). A wrong answer also writes one mistake entry.

Top level: an object with two lists, `mistakes` and `practice`.

### Field: practice (list of practice entries)

- **language**: text, 1 to 100 characters. The target language. Set by the server from the chosen pair.
- **activity**: text, 1 to 40 characters. For this app, always `overheard`. Set by the app.
- **topic**: text, up to 200 characters. For this app, the place id. Set by the app.
- **times**: whole number, at least 1. How many times this activity and topic were recorded. Set by the server (adds one each time).
- **lastAt**: text. The time of the last record, as an ISO date-time string. Set by the server.

A practice entry is matched by language, activity, and topic (ignoring case and surrounding spaces, `webui/src/features/linguistic/memory/memory.ts` line 33). A new answer moves the matching entry to the top. The list keeps at most 300 entries (`PRACTICE_MAX` in `webui/src/features/linguistic/memory/memory.ts`), dropping the oldest.

### Field: mistakes (list of mistake entries)

- **language**: text, 1 to 100 characters. The target language. Set by the server.
- **wrong**: text, up to 500 characters. The option the learner picked (cut to 500 characters by the page). Set by the app.
- **right**: text, 1 to 500 characters. The correct form: the scene's `key_phrase`. Set by the app.
- **note**: text, up to 500 characters. The meaning: the scene's `key_phrase_meaning`. Set by the app.
- **activity**: text, 1 to 40 characters. Always `overheard` for this app.
- **count**: whole number, at least 1. How many times this correction was recorded. Set by the server (adds one each time the same `right` phrase is missed in the same language).
- **lastAt**: text. The time of the last record, as an ISO date-time string.

A mistake is matched by language and `right` (ignoring case and surrounding spaces). The newest is first. The list keeps at most 200 entries (`MISTAKES_MAX`), dropping the oldest.

Example (values made up)

```
Example:
  mistakes: [
    {
      language: "Spanish",
      wrong: "Platform 4",
      right: "la plataforma 6",
      note: "platform 6",
      activity: "overheard",
      count: 2,
      lastAt: "2026-11-03T09:14:00.000Z"
    }
  ]
  practice: [
    {
      language: "Spanish",
      activity: "overheard",
      topic: "transport",
      times: 5,
      lastAt: "2026-11-03T09:14:00.000Z"
    }
  ]
```

## 3. My Words (server, per user)

- **Name and storage**: the namespace `linguistic-words`, stored as a JSON file in the same user-data folder, one file per user (`webui/src/features/linguistic/words/lib/words-store.ts`).
- **Owner key**: the signed-in username.
- **Write frequency**: on each wrong answer (a new word is added only if it is not already saved), and on each click of "Save word".

This app adds words in two ways.

- **From a wrong answer** (source `mistake`): the key phrase is added with `text` set to `right`, and `meaning` set to `note` (or to `right` if the note is empty). `reading`, `example`, and `lesson` are left empty.
- **From Save word** (source `engine`): the key phrase is added with `language`, `text` (up to 500 characters), `reading` (the key phrase reading, up to 500 characters), `meaning` (the key phrase meaning, up to 1000 characters), and `source` set to `engine`.

Fields the app sets (the rest are set by the save rules)

- **language**: text, 1 to 100 characters. The target language.
- **text**: text, 1 to 500 characters. The word or phrase in the target language.
- **meaning**: text, 1 to 1000 characters. What it means, in the native language.
- **reading**: text, up to 500 characters, optional. Romanised reading.
- **example**: text, up to 1000 characters, optional. Not set by this app.
- **source**: one of `word-of-the-day`, `sentence`, `idiom`, `translator`, `lesson`, `mistake`, `engine`. This app sets `mistake` or `engine`.
- **lesson**: optional. Not set by this app.
- **id**: text. A random id made on the server when the word is added.
- **box**: whole number, at least 0. The review box. Set to 0 for a new word.
- **dueAt**: text. When the word is next due. Set to the time of saving for a new word.
- **timesAsked**: whole number, at least 0. Set to 0 for a new word.
- **timesCorrect**: whole number, at least 0. Set to 0 for a new word.
- **lastAskedAt**: text or null. Set to null for a new word.
- **createdAt**: text. The time of saving.

Duplicates: a word already saved (same language and text, ignoring case and extra spaces) is not added again, so its review history is not reset (`webui/src/features/linguistic/words/lib/words.ts` line 31). The list holds at most 2000 words. When full, adding fails with "You can keep up to 2000 words. Remove some you know well first." The page then shows "Your progress could not be saved." for a wrong answer.

Example (values made up)

```
Example:
  {
    language: "Spanish",
    text: "la plataforma 6",
    meaning: "platform 6",
    source: "mistake",
    id: "3f9c1d2e-0000-4000-8000-000000000001",
    box: 0,
    dueAt: "2026-11-03T09:14:00.000Z",
    timesAsked: 0,
    timesCorrect: 0,
    lastAskedAt: null,
    createdAt: "2026-11-03T09:14:00.000Z"
  }
```

## 4. Activity log (server, per user)

- Each answer calls `logDone` with the key `linguistic:overheard:<hash of the place>:<date>`, the source `linguistic`, the area `language`, the proof `session`, and the label "Overheard" (`webui/src/features/linguistic/memory/store.ts` lines 62–71).
- Where the log is kept, and whether the same day is counted once, was not read (see the README open questions). See [../../organise/practice-log/README.md](../../organise/practice-log/README.md).

## Lifecycle

- **Created**: the saved form and scene are created on the first change or run in this browser. Practice and mistake records are created on the first answer. My Words entries are created on a wrong answer or on Save word.
- **Changed**: each new scene replaces the saved last scene. The practice entry for the same place is updated in place, and the mistake entry for the same correct phrase is updated in place (counts and dates change; the newest moves to the top). The draft is rewritten on each change.
- **Deleted**: this app never deletes any of these records. The saved draft is removed only when the browser's local storage is cleared. Learner memory and My Words are removed only by their own pages (not read here).
- **Exported**: this app has no export. It is not checked whether the memory or My Words pages export them.
- **Old records**: learner memory keeps at most 300 practice entries and 200 mistakes, dropping the oldest. My Words keeps at most 2000 words and refuses new ones when full. A saved scene whose language does not match the current pair is kept in storage but not shown. A draft that fails the schema is partly restored (its usable fields are kept).

## Links to other apps' data

- **My Words**: the key phrases go here. See [../my-words/README.md](../my-words/README.md).
- **Activity log**: one entry per answer. See [../../organise/practice-log/README.md](../../organise/practice-log/README.md).
- **Language pair**: read from the chosen pair profile for the learner. It is not changed by this app.

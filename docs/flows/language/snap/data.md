# Snap: data

This file lists every stored record that Snap reads or writes. The photo is not stored anywhere.

## What is stored

**1. Learner memory: practice entry**

- **Name:** `linguistic-memory` (namespace), record type `PracticeEntry` in `webui/src/features/linguistic/memory/types.ts`.
- **Storage:** the per-user data store (`webui/src/features/user-data/lib/user-data-store.ts`). Its layout is `<USER_DATA_DIR>/<username>/<namespace>.json`. `USER_DATA_DIR` defaults to a folder named `user-data` under `DATA_DIR`. Written with `updateUserData` in a file lock and an atomic write.
- **Owner key:** the signed-in username from `getCurrentIdentity()` on the server. The browser cannot set it.
- **Scope:** the chosen target language. Entries for other languages are kept but not shown when the learner studies a different language (`memoryFor`).
- **Write frequency:** once per successful **Explain photo** run. Repeats of the same topic update the same entry.

**2. Saved word (only when the learner presses Save word)**

- **Name:** `linguistic-words` (namespace), record type `SavedWord` in `webui/src/features/linguistic/words/types.ts`.
- **Storage:** the same per-user store, as one list. Written with `updateUserData` by `addWordsAction` (`webui/src/features/linguistic/words/actions/words.ts`).
- **Owner key:** `validateIdentity()` on the server.
- **Write frequency:** once per press of **Save word**. Snap does not save on its own.

**3. Activity log entry**

- **Written by:** `logDone` (`webui/src/features/practice/communication/log.ts`), called from `recordPractice` in `webui/src/features/linguistic/memory/store.ts`.
- **Key:** `linguistic:snap:<short hash of the topic>:<date>`. The date is the day of the run.
- **Fields:** source `linguistic`, area `language`, proof `session`, label "Snap and Learn" (from `PRACTICE_LABELS`).
- **Storage:** the activity-log store. Its file layout was not read in this pass (see Open questions in `README.md`).

**4. The photo**

- **Not stored.** The browser keeps the resized photo in memory for the page. It is sent once to the Server Action and is not written to any file or record by this app. The page note says "This app does not save the photo."

## Fields

### Practice entry (`PracticeEntry`)

- **`language`**: text, required, 1 to 100 characters. The target language the learner chose (for example "French"). Set by the app from the chosen pair. Meaning: which language this practice counts towards.
- **`activity`**: text, required, 1 to 40 characters. The activity name. Snap always writes `"snap"`. Set by the app. Meaning: which tool did the practice.
- **`topic`**: text, up to 200 characters, may be empty. For Snap, the kind of thing photographed, as the model named it in the language of the learner's native language (for example "a menu"). Set by the model, then cut to 200 characters by `recordPractice`. Meaning: a short label for the practice.
- **`times`**: whole number, at least 1. Starts at 1; goes up by 1 each time the same language, activity and topic are practised. Set by the app. Meaning: how often.
- **`lastAt`**: text. An ISO 8601 date and time (for example "2027-01-01T09:30:00.000Z"). Set by the app at each run. Meaning: when it was last practised.

Rules: at most 300 practice entries are kept (`PRACTICE_MAX`). The newest entry goes first and the oldest is dropped when the limit is passed. Damaged entries are dropped when the file is read (`readMemory`).

### Saved word (`SavedWord`), as Snap creates it

- **`language`**: text, required, 1 to 100 characters. The target language. Set by the app from the result.
- **`text`**: text, required, 1 to 500 characters. The phrase in the target language, as the model wrote it. Set by the model.
- **`meaning`**: text, required, 1 to 1000 characters. The meaning in the native language. Set by the model. Must not be blank, or the button does not appear (`SaveWordButton` returns nothing).
- **`reading`**: text, optional, up to 500 characters. A romanised reading, empty for Latin script. Set by the model.
- **`source`**: fixed value `"engine"` for Snap. Set by the app.
- **`example`** and **`lesson`**: not set by Snap.
- **`id`**: text, set by the app (a random ID).
- **`box`**: whole number, starts at 0. Review stage. Set by the app.
- **`dueAt`**: text, the ISO date and time the word is next due. Starts at the save time. Set by the app.
- **`timesAsked`** and **`timesCorrect`**: whole numbers, start at 0. Set by the app when the word is reviewed in My Words.
- **`lastAskedAt`**: text or empty, starts empty.
- **`createdAt`**: text, the ISO date and time of the save.

A list holds at most 2000 words. A save beyond that is refused with "You can keep up to 2000 words. Remove some you know well first." (`words/lib/words.ts`).

## Example

Example (made-up values, not from a real learner):

```
linguistic-memory for user "example-user"
{
  "mistakes": [],
  "practice": [
    {
      "language": "Spanish",
      "activity": "snap",
      "topic": "a lunch menu",
      "times": 2,
      "lastAt": "2027-01-01T12:00:00.000Z"
    }
  ]
}

linguistic-words entry (saved from a result)
{
  "language": "Spanish",
  "text": "la cuenta",
  "meaning": "the bill",
  "source": "engine",
  "id": "example-id-1",
  "box": 0,
  "dueAt": "2027-01-01T12:05:00.000Z",
  "timesAsked": 0,
  "timesCorrect": 0,
  "lastAskedAt": null,
  "createdAt": "2027-01-01T12:05:00.000Z"
}
```

The memory file also holds a `mistakes` list that Snap never writes. The words file holds the learner's other saved words, which Snap does not change.

## Lifecycle

- **Created:** the practice entry is created the first time a photo is explained for a language and topic. The saved word is created when the learner presses **Save word**. The activity-log entry is created on each successful run.
- **Changed:** the practice entry's `times` and `lastAt` change on each repeat. A saved word changes later in My Words when it is reviewed (not by Snap).
- **Deleted:** Snap deletes nothing. The practice list drops the oldest entries past 300. No control on this page removes a saved word.
- **Exported:** not verified in this pass.
- **Old records:** practice entries are kept up to the 300 limit. Saved words stay until removed elsewhere. Nothing migrates old records in Snap's code.

## Links to other apps' data

- **My Words** (`../my-words/README.md`): reads the saved words that Snap writes.
- **Learner memory** (`linguistic-memory`): shared with the other Language apps. Each app writes its own activity name. How the other apps read these entries is documented in their own folders.

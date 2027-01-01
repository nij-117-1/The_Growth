# Translation Challenge: data

This file lists every record the app reads or writes. It has three stored records, one read-only record, and one exported file. Each field is given with its code name, type, meaning to the learner, whether it is required, its allowed values, and who sets it: the learner (person), the app, or the model.

Terms used here:

- **Draft:** the form values and the current challenge, kept in the browser so a refresh does not lose them.
- **Progress:** the learner's attempt, the reveal toggle, and the feedback for that attempt. It is stored inside the challenge.
- **Learner memory:** the list of mistakes kept for each account and language. It is shared with other language tools.
- **My Words:** the list of words and phrases the learner saved for review. It is shared with other language tools.
- **Pair:** the learner's native language and the language they are learning. It is chosen on the Linguistic page.

## 1. Browser draft (this device only)

- **Name:** the saved draft of the page.
- **Storage:** the browser's local storage, under the key `linguistic.language-tester.challenge.v1`. The page is not wrapped in `ToolSessions`, so the draft is not on the server.
- **Owner key:** the browser on this device. It is not linked to the signed-in account. Another browser or device has its own draft.
- **Write frequency:** after each change to the form, and after each new challenge, check, reveal toggle, or keystroke in the answer box. Writes are paused for 300 ms, so quick typing saves once.
- **Envelope fields:**
  - `form` (object): the form values. Required. The fields are listed below.
  - `result` (object or null): the current challenge. Required, but may be null. Fields are listed below.
  - `savedAt` (string, ISO date and time): when the draft was last written. Optional. Set by the app.

### 1.1 Form values (`form`)

- **`level`** (string): the CEFR level for the challenge. A1 is beginner and C2 is proficient. Allowed values: `A1`, `A2`, `B1`, `B2`, `C1`, `C2`. Default: the learner's saved level, or `B1` if none. Set by the learner (Level), or by the app when the saved level changes.
- **`scenario`** (string): the situation the line is about, such as "Asking for directions". Required for a valid submit. Allowed: 1 to 500 characters after trimming, or the word `random`, which lets the server choose. Set by the learner (Situation or an example button).
- **`user_persona`** (string): who the learner is pretending to be, such as "A nurse". Allowed: 1 to 500 characters after trimming, or `random`. Set by the learner (About you).
- **`direction`** (string): what the challenge asks. Allowed: `random`, `translate_to_target`, `translate_to_native`, `explain_meaning`. Default: `random`. Set by the learner (Direction).
- **`custom_instructions`** (string): optional extra focus, such as "past tense". Optional. Allowed: up to 1000 characters. Default: empty. Set by the learner (Focus).

Drafts saved while typing may hold text that is too short or too long. The page keeps the usable fields when it restores a draft, and falls back to defaults for the others.

### 1.2 Current challenge (`result`)

- **`id`** (string, optional): the identifier of this set. Set by the app when the challenge is made.
- **`pair`** (object, optional): `native` (string) and `target` (string), the learner's two languages at the time the challenge was made. Set by the app. Used to show the stale-pair warning and to choose the language for reading aloud.
- **`level`** (string, optional): the CEFR level the challenge was made for. Set by the app, from the form.
- **`test_type`** (string, required): the direction used. One of the three directions (`translate_to_target`, `translate_to_native`, `explain_meaning`). Set by the app, after resolving "random".
- **`challenge_instruction`** (string, default empty): the instruction the learner reads, in the native language. Set by the model. The app removes Markdown marks from it. The model is asked for 5 to 500 characters.
- **`source_text`** (string, required, at least 1 character): the line to translate or explain. Set by the model. Plain text. The model is asked for up to 1000 characters.
- **`correct_reference`** (string, default empty): the model answer. Set by the model. The model is asked for 1 to 2000 characters.
- **`vocabulary_highlights`** (list of strings, default empty list): the words to watch. Set by the model. The model is asked for up to 12 words, each 1 to 100 characters. The prompt asks for up to 6.
- **`cultural_tip`** (string or null, default null): a short note on why the phrasing is used. Set by the model. Shown only after a check or a reveal. The model is asked for up to 1000 characters.
- **`progress`** (object, optional): the learner's work on this set. Older drafts may not have it. An invalid progress object is ignored, and the challenge still loads.
  - **`attempt`** (string, required): the learner's answer. Set by the learner. The form allows up to 2000 characters.
  - **`revealed`** (boolean, required): whether the model answer is open. Set by the learner.
  - **`feedback`** (object, optional): the check result. Set by the model. Fields listed below.
  - **`checkedAttempt`** (string, optional): the trimmed text that was checked. Set by the app. Used to show that the feedback is out of date after an edit.

### 1.3 Feedback (`progress.feedback`)

- **`feedback`** (string, required): what works and what to change, in the native language, with short bullet points. Set by the model. The model is asked for 1 to 2000 characters.
- **`corrected_version`** (string or null, required): the learner's answer with only the mistakes fixed, or null if nothing needs fixing. Set by the model. Up to 2000 characters.
- **`improvement_tip`** (string or null, required): one rule to remember, or null. Set by the model. Up to 500 characters.
- **`verdict`** (string, required): one of `correct`, `close`, `incorrect`. Set by the model. The app shows "Correct", "Close. A few things to fix.", or "Not yet. See the notes below.".

### 1.4 Level marker

- **Name:** the marker that stops the saved level from being applied again on every visit.
- **Storage:** the browser's local storage, under the key `linguistic.level-applied.challenge`.
- **Value:** a CEFR level string (`A1` to `C2`). Set by the app, once each time the saved level changes.

## 2. Learner memory: mistakes (server)

- **Name:** the mistakes list inside learner memory.
- **Storage:** one JSON file for the account, named `linguistic-memory.json`, in the user data folder. The user data folder is `USER_DATA_DIR` if that is set, otherwise the `user-data` folder under `DATA_DIR`. The file also holds practice entries from other language tools.
- **Owner key:** the signed-in account. Entries are also grouped by the learner's target language.
- **Write frequency:** after a check, when the rules below produce a mistake. Repeat checks of the same correction write again.
  - **Translate into the target language:** saved when the verdict is "close" or "incorrect", and the attempt is not the same as the corrected version (ignoring case, spacing, and outer punctuation).
  - **Translate into the native language, or explain the meaning:** saved only when the verdict is "incorrect", and the attempt is not the same as the source line.
  - **Never saved:** a "correct" verdict, or a check made after the learner's target language has changed since the challenge was made. A change to the native language alone does not stop a save.

Each mistake entry has these fields:

- **`language`** (string, required): the target language. Allowed: 1 to 100 characters. Set by the app, from the saved pair on the server.
- **`wrong`** (string, required): what the learner wrote. Allowed: up to 500 characters. The app trims it and keeps the first 500 characters. Set by the app, from the learner's answer.
- **`right`** (string, required): the correct form, in the target language. Allowed: 1 to 500 characters. Set by the app. It is the corrected version (or the model answer) for translation into the target language, or the source line for the other two directions.
- **`note`** (string, required, may be empty): a short explanation. Allowed: up to 500 characters. Set by the app. It is the source line for translation into the target language, or the model answer for the other two directions.
- **`activity`** (string, required): the tool that saw the mistake. Always `language-tester` for this page. Allowed: 1 to 40 characters.
- **`count`** (integer, required): how many times this correction has been saved. Allowed: 1 or more. Set by the app. Goes up by one for each save with the same language and correct form.
- **`lastAt`** (string, required): the date and time of the latest save, in ISO format. Set by the app.

Lifecycle:

- **Created:** when a mistake with a new correct form is saved for the target language.
- **Changed:** on a repeat save, the count goes up, the date and time change, and the wrong answer and note are replaced by the latest ones. The entry moves to the top of the list.
- **Deleted:** this page never deletes a mistake. The list is capped at 200 entries, and the oldest are dropped when the cap is passed. Deleting in other views was not checked.
- **Old entries:** damaged entries in the file are dropped when the file is read.

## 3. My Words (server)

- **Name:** the saved words list.
- **Storage:** one JSON file for the account, named `linguistic-words.json`, in the user data folder (the same folder as the memory file).
- **Owner key:** the signed-in account.
- **Write frequency:** when a mistake is saved and its correct form is not already in the list for that language. Case and spacing are ignored when comparing. A word that is already saved is not changed.

Each new word written by this page has these fields:

- **`language`** (string, required): the target language of the word. Allowed: 1 to 100 characters. Set by the app.
- **`text`** (string, required): the correct form. Allowed: 1 to 500 characters. Set by the app. Same value as the mistake's `right`.
- **`meaning`** (string, required): the meaning shown for review. Allowed: 1 to 1000 characters. Set by the app. It is the note, or the correct form if there is no note.
- **`source`** (string, required): where the word came from. Always `mistake` for this page. Allowed values: `word-of-the-day`, `sentence`, `idiom`, `translator`, `lesson`, `mistake`, `engine`.
- **`id`** (string, required): a unique identifier. Set by the app.
- **`box`** (integer, required): the review box. New words start at `0`. Set by the app.
- **`dueAt`** (string, required): when the word is next due for review. New words are due straight away. Set by the app, in ISO format.
- **`timesAsked`** (integer, required): how many times the word has been asked. Starts at `0`.
- **`timesCorrect`** (integer, required): how many times it was answered correctly. Starts at `0`.
- **`lastAskedAt`** (string or null, required): when it was last asked. Starts as null.
- **`createdAt`** (string, required): when it was saved, in ISO format. Set by the app.

Optional fields `reading`, `example`, and `lesson` are not written by this page.

Lifecycle:

- **Created:** on the first mistake with a new correct form for the target language.
- **Changed:** by the review tools, which move the word between review boxes. This page does not change saved words.
- **Deleted:** this page never deletes a word. Deleting in other views was not checked.
- **Limit:** the list holds up to 2000 words. When it is full, the save fails. The page does not show this (see the Open questions in [README.md](README.md)).

## 4. Language profile (read only)

- **Name:** the learner's chosen language pair.
- **Storage:** one JSON file for the account, named `language-profiles.json`, in the user data folder. It is written on the Linguistic page, not by this page.
- **What this page reads:** `nativeLanguage` (string), `targetLanguage` (string), `level` (CEFR level, optional), and `goal` (string, optional). The goal is sent to the model. The level sets the default level and the follow-level marker.
- **Failure:** if no pair is chosen, the server throws the message "Choose a language pair on the Linguistic page before using this tool.".

## 5. Export (not stored)

- **Copy and Download** build a Markdown text from the current challenge in the browser. Nothing is stored on the server. The text includes the source line, the learner's attempt, the feedback, the model answer, the vocabulary, and the cultural tip.
- The text leaves the device only when the learner copies it, downloads it, or pastes it somewhere else.

## Example

Example (made-up values): the draft for one challenge, in this browser.

```
Key: linguistic.language-tester.challenge.v1
form:
  level: "B1"
  scenario: "Asking for directions"
  user_persona: "A tourist in a hurry"
  direction: "translate_to_target"
  custom_instructions: ""
result:
  test_type: "translate_to_target"
  source_text: "Is the next train going to the harbour?"
  correct_reference: "Fährt der nächste Zug zum Hafen?"
  progress:
    attempt: "Fährt der nächste Zug zum Hafen"
    revealed: false
    checkedAttempt: "Fährt der nächste Zug zum Hafen"
    feedback: { verdict: "close", corrected_version: "Fährt der nächste Zug zum Hafen?" }
savedAt: "2027-01-01T10:00:00.000Z"
```

The same check also writes one entry to learner memory (`language` "German", `right` "Fährt der nächste Zug zum Hafen?", `activity` "language-tester", `count` 1), and one new word to My Words with the same text.

## Links to other apps' data

- **Language profiles:** read on every generate and check. Set on the Linguistic page.
- **Learner memory and My Words:** written here, and also written by the multiple-choice test (`../language-quiz/README.md`) and the fill-in-the-blank test (`../fill-in-the-blank/README.md`).

## Privacy notes

- The learner's attempt, the situation, the persona, and the focus text are personal text. They are sent to the model when the learner presses **New challenge** or **Check my answer**. See [architecture.md](architecture.md) for what is sent.
- The draft stays in this browser until it is cleared. Clearing a draft does not delete memory or My Words.
- The mistakes list and My Words stay on the server until they are deleted in the memory or word views. No retention period was found in the code.

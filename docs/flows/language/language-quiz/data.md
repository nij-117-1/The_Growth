# Language Quiz: data

This file lists every stored record the quiz reads or writes. It covers the browser draft, the browser Past scores list, the browser level marker, and two server records (learner memory and My Words). Field names and types match the code.

Key terms used below:

- **Person**: the learner using the app.
- **App**: the code, which fills in a field without asking anyone.
- **Model**: the AI model, which writes the questions and their text.
- **Browser storage**: the browser's local storage on this device. It is not tied to an account.
- **App data folder**: the folder set by the `DATA_DIR` setting. Per-person files go in a `user-data` subfolder, one folder per person. The `USER_DATA_DIR` setting can point that subfolder somewhere else (source comment in `webui/src/features/user-data/lib/user-data-store.ts`).

## 1. Draft (browser storage)

- **Storage**: browser storage, key `linguistic.language-tester.assessment.v1`. This page is not inside a sessions wrapper, so the key is used directly.
- **Owner key**: none. One draft per browser on this device.
- **Written**: when any form field changes, when a test is written, and after each answer or check. Writes are delayed about 300 ms.
- **Read**: on page load, and it is checked against the form schema. A damaged draft falls back to the defaults.

The record is called `PersistedDraft`:

- **form**: object (the form values).
  - **level**: text, one of `A1`, `A2`, `B1`, `B2`, `C1`, `C2`. Default `B1`, or the saved profile level when one is set. Set by the person (Level) or by the app (it follows the saved level).
  - **num_questions**: whole number, 1 to 10. Default `5`. Set by the person (Questions slider).
  - **scenario**: text, 1 to 500 characters after trimming. The value `random` is allowed. Default `random`. Set by the person (Situation).
  - **user_details**: text, 1 to 500 characters after trimming. The value `random` is allowed. Default `random`. Set by the person (About you). This is personal data if the person writes about themselves.
  - **custom_instructions**: text, up to 1000 characters. Default empty. Set by the person (Focus, optional).
- **result**: the current test, or `null` (see the next section). Set by the app, and by the person's answers.
- **savedAt**: text, optional, a date and time in ISO form. Set by the app on each save.

The test (`result`), type `AssessmentResult`:

- **id**: text, optional. The seed for the run, starting `assessment_`. Set by the app. Tests saved before ids existed are identified by their content instead.
- **pair**: object, optional, with **native** (text) and **target** (text). The languages the test was written for. Set by the app, from the saved pair.
- **level**: one of the six CEFR values, optional. The level the test was written for. Set by the app, from the form.
- **assessment_title**: text, default empty. The title the model wrote. Set by the model.
- **level_rationale**: text, default empty. Why the questions fit the level. Set by the model.
- **questions**: list of at least one question. Set by the model, with the options shuffled by the app.
  - **id**: text. Set by the model.
  - **text**: text. The question. Set by the model, with any Markdown removed by the app.
  - **options**: object with **A**, **B**, **C**, **D** (each text, 1 to 500 characters). Set by the model, then shuffled by the app.
  - **correct**: text. The letter (A to D) of the right option, set by the app after shuffling.
  - **explanation**: text, default empty. Why the right option is right, in the learner's native language. Set by the model.
- **progress**: object, optional.
  - **answers**: a map from question position (`"0"`, `"1"`, and so on) to a letter `A` to `D`. Set by the person.
  - **checked**: true or false. Set by the person (Check answers and the retry and reset actions).

Example (made-up values):

```json
{
  "form": {
    "level": "B1",
    "num_questions": 2,
    "scenario": "Asking for directions",
    "user_details": "random",
    "custom_instructions": ""
  },
  "result": {
    "id": "assessment_example-0001",
    "pair": { "native": "English", "target": "Spanish" },
    "level": "B1",
    "assessment_title": "Finding the station",
    "level_rationale": "Short questions about directions, with common verbs in the present tense.",
    "questions": [
      {
        "id": "q1",
        "text": "Which phrase asks where the station is?",
        "options": { "A": "¿Dónde está la estación?", "B": "Quiero un café.", "C": "Hace frío.", "D": "Estoy cansado." },
        "correct": "A",
        "explanation": "“¿Dónde está…?” asks for a location."
      }
    ],
    "progress": { "answers": { "0": "A" }, "checked": false }
  },
  "savedAt": "2027-01-01T10:00:00.000Z"
}
```

## 2. Past scores (browser storage)

- **Storage**: browser storage, key `linguistic.language-tester.assessment.scores.v1`.
- **Owner key**: none. One list per browser.
- **Written**: on each "Check answers". A test that is checked again replaces its earlier entry. The list holds at most 10 entries, newest first.
- **Read**: entries that do not match the schema are dropped. The list is rewritten on the next save.

Each entry (`ScoreEntry`):

- **id**: text, 1 to 2000 characters. The test's id, or its content key for older tests. Set by the app.
- **level**: one of the six CEFR values. The test's level. Set by the app.
- **score**: whole number, 0 or more, and not more than `total`. The number of correct answers. Set by the app.
- **total**: whole number, 1 or more. The number of questions. Set by the app.
- **savedAt**: text, a date and time in ISO form. Set by the app when the check happens.

## 3. Level marker (browser storage)

- **Storage**: browser storage, key `linguistic.level-applied.assessment`.
- **Content**: text, the saved profile level last applied to this tool. It is one of the six CEFR values.
- **Written**: when the saved level changes. It stops the saved level from being applied again on every visit, so a level picked by hand stays. Set by the app.

## 4. Learner memory (server)

- **Storage**: a file named `linguistic-memory.json` in the person's folder inside the user-data folder (namespace `linguistic-memory`).
- **Owner key**: the signed-in user, from the server's current identity. The browser does not send it.
- **Written**: on each "Check answers", once for each wrong answer, when the test's target language matches the saved pair.
- **Read**: by the other Linguistic tools that show memory. Which tools read it was not checked.

The file holds two lists. This quiz writes only `mistakes`.

Each mistake (`Mistake`):

- **language**: text, 1 to 100 characters. The target language, from the saved pair. Set by the app.
- **wrong**: text, up to 500 characters. The option the person chose, trimmed. Set by the app, from the person's answer.
- **right**: text, 1 to 500 characters. The correct option's text, trimmed. Set by the app, from the model's question.
- **note**: text, up to 500 characters. The question's explanation, or the question text when there is no explanation. Set by the app, from the model's output.
- **activity**: text, 1 to 40 characters. Always `language-tester` for this quiz. Set by the app.
- **count**: whole number, 1 or more. How many times this same correction has been recorded for this language. Set by the app.
- **lastAt**: text, a date and time in ISO form. Set by the app.

The list `practice` (each entry with **language**, **activity**, **topic**, **times**, **lastAt**) is not written by this quiz.

## 5. My Words (server)

- **Storage**: a file named `linguistic-words.json` in the person's folder inside the user-data folder (namespace `linguistic-words`).
- **Owner key**: the same signed-in user as learner memory.
- **Written**: for each wrong answer recorded by a check, when no word with the same language and text is already saved. The list holds at most 2000 words.
- **Read**: by the My Words app and other Linguistic tools. Not checked here.

Fields the quiz sets on each new word (`SavedWord`):

- **id**: text. A new random id. Set by the app.
- **language**: text, 1 to 100 characters. The target language. Set by the app.
- **text**: text, 1 to 500 characters. The correct option's text. Set by the app.
- **meaning**: text, 1 to 1000 characters. The question's explanation, or the correct option's text when there is none. Set by the app.
- **source**: the fixed value `mistake`. Set by the app.
- **box**: whole number, 0 or more. `0` when created. Set by the app. How later values change was not read (it belongs to the My Words code).
- **dueAt**: text, a date and time in ISO form. Set to the creation time. Set by the app.
- **timesAsked**: whole number. `0` when created. Set by the app.
- **timesCorrect**: whole number. `0` when created. Set by the app.
- **lastAskedAt**: `null` when created. Set by the app.
- **createdAt**: text, a date and time in ISO form. Set by the app.

The fields **reading**, **example**, and **lesson** are optional. This quiz does not set them.

If the list is full, adding the word fails with "You can keep up to 2000 words. Remove some you know well first." The mistake is still kept in learner memory, and the quiz continues.

## Lifecycle

- **Created**:
  - The draft is created on the first form change or the first test.
  - A test is created when it is written. Its id is set then.
  - A score entry is created on "Check answers".
  - Memory and My Words entries are created on "Check answers" for each wrong answer.
- **Changed**:
  - Answers and the checked flag change on every answer and check.
  - Regenerate, Try {level} next, and a new test from Start test replace the draft's test when they succeed.
  - A second check of the same test replaces its score entry.
  - A mistake that is wrong again on a later check raises its `count`. Each check records all the wrong answers on the test at that time, so a retry that is still wrong is counted again.
- **Deleted**:
  - Clear saved draft removes the draft key, and so the form and the test.
  - Reset to defaults keeps the draft key, but writes the defaults with `result` set to `null`. The current test is gone.
  - Clear scores empties the Past scores list.
  - Learner memory and My Words are not deleted by this quiz. Removal happens in other screens, which were not checked.
- **Exported**:
  - Copy and Download write the test and its answer key as Markdown, built from the draft in the browser. No file is stored on the server. The Markdown includes the question text, the four options, and the answer key with its explanations. It does not include the person's answers.
- **Old records**:
  - Drafts saved before later fields existed still load, because those fields are optional.
  - Damaged score entries and mistakes are dropped when read. The next save writes the list without them.
- **Retention**: nothing expires automatically. The draft stays until it is cleared. Past scores keeps 10 entries. Learner memory keeps 200 mistakes, and the oldest are dropped first. My Words keeps 2000 words.

## Links to other apps' data

- **Language profile** (`language-profiles.json`, namespace `language-profiles`, in the person's folder): read on the server for the pair, level, and goal. This quiz does not write it. The page also reads the saved level in the browser.
- **My Words**: see `../my-words/README.md`.
- **Learner memory**: read by other Linguistic tools. Not checked here.

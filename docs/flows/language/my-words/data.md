# My Words: data

## 1. Saved words (server, `linguistic-words`)

- **Name**: saved words list.
- **Storage**: user data store, file `linguistic-words`, one list per user.
- **Owner**: the signed-in user (set by the server from the session, never from the browser).
- **Write frequency**: on each save from another tool, each removal or restore, and each answer in a review round.
- **Limit**: 2000 words (`WORDS_MAX`). Adding beyond it fails with "You can keep up to {WORDS_MAX} words. Remove some you know well first."
- **Damaged entries**: dropped on read without an error.

Fields (`SavedWordSchema`, in `features/linguistic/words/types.ts`):

- **id**: text. A random unique id made when the word is added. Set by the app. Required.
- **language**: text, 1 to 100 characters. The language of `text`. Set by the app (from the saved pair or the tool). Required.
- **text**: text, 1 to 500 characters. The word or phrase in the target language. Set by the app or model. Required.
- **meaning**: text, 1 to 1000 characters. Its meaning in the native language. Required.
- **reading**: text, up to 500 characters. Romanized reading or pronunciation. Optional.
- **example**: text, up to 1000 characters. An example sentence. Optional.
- **source**: one of `word-of-the-day`, `sentence`, `idiom`, `translator`, `lesson`, `mistake`, `engine`. Required. Shown as the source label (for example "Word of the Day", "A mistake you made", "Practice").
- **lesson**: the whole idiom lesson, if saved from Idioms. Optional. Not written by this app (see README Open questions).
- **box**: whole number, 0 to 5. The memory stage. New words are 0. Set by the app.
- **dueAt**: text, ISO time. When the word is next due. New words are due at once. Set by the app.
- **timesAsked**: whole number, 0 or more. Answers given (on time or early). Set by the app.
- **timesCorrect**: whole number, 0 or more. Answers marked "I knew it". Set by the app.
- **lastAskedAt**: text, ISO time, or null. Last answer time. Set by the app.
- **createdAt**: text, ISO time. When the word was first saved. Set by the app.

Example (made-up values, Example):

```
id: "3f1c0e2a-..."
language: "Japanese"
text: "ありがとうございます"
reading: "arigatou gozaimasu"
meaning: "thank you (polite)"
example: "ありがとうございます、助かりました。"
source: "engine"
box: 2
dueAt: "2027-01-04T08:00:00.000Z"
timesAsked: 3
timesCorrect: 2
lastAskedAt: "2027-01-01T08:00:00.000Z"
createdAt: "2026-12-30T10:00:00.000Z"
```

## 2. Review schedule (rules, not stored separately)

- The schedule is in `features/learning/memory-questions/lib/review.ts`.
- **Intervals by stage (days)**: stage 0: 0; stage 1: 1; stage 2: 3; stage 3: 7; stage 4: 14; stage 5: 30.
- **Correct answer on time**: stage goes up by one (max 5); next review is the interval from now.
- **Wrong answer**: stage goes to 0; due again straight away.
- **Early answer** (word not due yet): a correct answer adds to the counts only; the stage and due time stay. A wrong early answer resets like a wrong on-time answer.
- **Well known** means stage 3 or higher.

## 3. Review log

- Not stored per word. The activity log gets one entry per answer (below).

## 4. Activity log entry (server, `activity-log`)

- Written by each answer in a review round.
- Key: `linguistic:words:<date>`, so several answers on one day count once.
- Label: **Word review**. Area `language`, proof `measured`, source `linguistic`.

## Lifecycle

- **Created**: when another tool saves a word or when a wrong answer adds its correction (`source` `mistake`). A word already saved (same language and text, ignoring case and spacing) is not added again and keeps its history.
- **Changed**: each answer updates stage, due time and counts.
- **Deleted**: by the trash icon. Kept in the browser only until the Undo toast closes; Undo restores it with its history.
- **Old records**: no automatic expiry. The 2000-word limit is the only cap.
- **Export**: not in this app. Not found in the code.

## Links to other apps' data

- Written by: Word of the Day, Sentence of the Day, Everyday Phrases, Sounds and Script, Daily Language Lesson, Overheard, Language Roleplay and the mistake log (see `architecture.md`).

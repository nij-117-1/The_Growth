# Mastery: data

This file lists every record Mastery reads or writes. All of it is one document per person, plus two activity-log entries for each finished exam or room. Each AI call sends parts of this data to the person's configured model.

## Where the data is kept

- **Storage**: one JSON document per person, in the user data folder (`USER_DATA_DIR`, or `DATA_DIR/user-data` by default). The namespace is `path.mastery` (`PATH_NAMESPACES.mastery` in `webui/src/features/path/lib/store.ts`). Read and written through `readUserData` and `updateUserData` in `webui/src/features/path/mastery/lib/store.ts`.
- **Owner key**: the signed-in person's username, from `validateIdentity()`.
- **Saving**: each change is a read-then-write inside a file lock (`changeField` and `updateMastery` in `lib/action-helpers.ts` and `lib/store.ts`).
- **Reading**: `normalizeDoc` in `lib/mastery.ts` fills in missing lists and fields, so older or partial documents still open.
- **Sharing**: the footnote on the page says fields are shared across all the person's skills. The document is one per person, not one per skill.
- **Limits** (`LIMITS` in `types.ts`):
  - Fields per person: 10.
  - Topics per field: 60.
  - Sources per field: 8.
  - Open and fixed mistakes kept per field: 200 (the newest are kept).
  - Field name: 80 characters.
  - Topic title: 140 characters.
  - Source passage: 8,000 characters (at least 20).
  - Answer or reply: 2,000 characters.
  - Other text (claims, notes, verdict parts): 1,500 characters.
  - Mistakes added per exam: 3. Per debrief: 3.
  - Open mistakes shown to the examiner per topic: 5.

## Stored records

### Record 1: the Mastery document

- **Key**: the whole document is one JSON object in `path.mastery`.
- **Written by**: every action in `actions.ts` and `room-actions.ts`. Each returns the whole saved document to the screen.
- **Shape**: the active field id and the list of fields.

**Fields of the document** (`MasteryDoc` in `types.ts`)

- `activeId`: text. The id of the field shown first. Set by the person (`selectFieldAction`); repaired to the first field if it points to a missing field.
- `fields`: a list of fields.

**Fields of one field** (`Field`)

- `id`: text. Made by the app. Set by the app.
- `name`: text. The subject, for example "Kubernetes". Set by the person.
- `topics`: a list of topics.
- `sources`: a list of source passages.
- `misses`: a list of mistakes.
- `exam`: the open exam, or null.
- `last`: the last finished verdict, or null. Kept until the next exam starts or the topic is removed.
- `room`: the open Hostile room, or null.
- `report`: the last debrief, or null.

**Fields of a topic** (`Topic`)

- `id`: text. Made by the app.
- `title`: text. Set by the person or drafted by the AI. Up to 140 characters; duplicates on the same field are skipped (case-insensitive).
- `level`: a whole number from 0 to 5. How many proof levels have been passed. Set by the verdict rule.
- `pendingDay`: a date (`YYYY-MM-DD`) or null. The day of a first pass at the next level; a pass on a later day earns the level. Set by the app.
- `lastPassed`: a date or null. The day a level was last held or earned. Set by the app.
- `lastExamined`: a date or null. The day of the last exam on the topic. Set by the app.

**Fields of a source** (`Source`)

- `id`: text. Made by the app.
- `title`: text. Where it is from. Set by the person; up to 140 characters.
- `text`: text. The passage. Set by the person; 20 to 8,000 characters.

**Fields of a mistake** (`Miss`)

- `id`: text. Made by the app.
- `topicId`: text. The topic it belongs to.
- `wrong`: text. What the person said. Set by the person's answer (clipped to 1,500 characters).
- `right`: text. The correct point, from the AI. Set by the AI's verdict or debrief.
- `sure`: true or false. Whether the person said they were certain. Set by the person's confidence choice.
- `day`: a date. When it was recorded.
- `fixedDay`: a date or null. Set when a later exam shows the mistake is fixed.

**Fields of an open exam** (`Exam`)

- `id`: text. Made by the app.
- `topicId`: text.
- `level`: 1 to 5. The proof level being examined.
- `recheck`: true or false. True when the level was earned before.
- `turns`: a list. Each has `question` (text from the AI) and `answer` (the person's text; empty until answered). The last turn has no answer while the exam is open.

**Fields of a finished verdict** (`ExamResult`, stored as `last`)

- `examId`, `topicId`, `level`.
- `verdict`: one of `pass`, `partial`, `fail` (shown as "Passed", "Partly there", "Not yet").
- `confidence`: one of `guess`, `fairly`, `sure` (shown as "Guessing", "Fairly sure", "Certain").
- `wentWell`, `gaps`, `modelAnswer`: text from the AI.
- `source`: a title and a quote, or null. Kept only when the quote appears word for word in a saved source (ignoring case and quote marks).
- `note`: the short status line from the verdict rule.
- `before`: a copy of the topic as it was before the verdict. Used to undo the verdict.
- `missIds`, `fixedIds`: the mistakes added and the ones marked fixed.
- `disputed`: true or false.

**Fields of an open room** (`Room`)

- `id`: text. Made by the app.
- `topicId`: text.
- `trap`: a turn number, or absent. The turn where the confident one is false. Not sent to the browser.
- `turns`: a list. Each has `who` (the sceptic, the confident one or the beginner), `text` (the AI's line), `answer` (the person's reply, empty until given), and `claim` (for the confident one's turns): `claim`, `isTrue` and `truth`. The claim fields are hidden from the browser until the room closes.

**Fields of a debrief** (`RoomReport`, stored as `report`)

- `roomId`, `topicId`.
- `people`: one entry per character, each with `who`, `outcome` (`held`, `shaky` or `lost`, shown as "You held up", "Shaky", "You lost this one") and a `note`.
- `manner` and `next`: text from the AI.
- `claims`: the confident one's claims, with whether each was true and the truth. Shown on screen after the room closes.
- `missIds`: the mistakes added by the debrief.
- `disputed`: true or false.

## What the AI receives (per call)

- **Topic drafting**: the field name, the topics already listed, and up to 8,000 characters of sources.
- **Questions**: the field name, the topic, the proof level and what it needs, up to 20,000 characters of sources (most related first), up to 5 open mistakes on the topic, and the exam so far (questions and the person's answers).
- **Verdicts**: the same as questions, plus the exam's answers and the person's confidence choice.
- **Room lines**: the field, the topic, sources, and the room so far (the person's replies included). For the confident one's line, the claim rule is added.
- **Debrief**: the room so far, the claims and their truth, and the field and topic.

The AI receives the person's replies and confidence, and the source passages they pasted. Nothing else from other apps is sent.

## What the AI returns

- **Topic drafting**: 10 to 20 short topic names.
- **Questions**: one question, 1 to 4 sentences.
- **Verdicts**: reasoning (not shown), a verdict, what went well, what was missing, a strong answer (under 150 words), a quote from the sources (empty if none), up to three mistakes, and the ids of mistakes now fixed.
- **Room lines**: one short line per turn; the confident one's line includes a claim.
- **Debrief**: each character's outcome and note, a manner note, a next step, and the claims.

## Activity log entries

- **Finished exam**: one entry, key `path:mastery:[exam id]`, on the day of the verdict, source "path", area "knowledge", proof "session", label "Mastery exam". Written by `recordActivity` in `webui/src/features/activity-log/lib/store.ts`.
- **Closed room**: one entry, key `path:mastery-room:[room id]`, same fields, label "Hostile room".
- **Undo**: a verdict or room that is disputed removes its entry (`removeActivity`), but only when the dispute really changes the counted result.
- **Removing a topic**: its exam, room and report are cleared; the activity entries are not removed by this app (not traced further).

## Not saved

- **Spoken lines**: played in the browser or sent to the server voice endpoint for playback; nothing is stored by Mastery.
- **Text being typed**: the answer, reply, topic and source boxes keep their text only in the browser until the action succeeds.

## Lifecycle

- **Created**: a field (with the name), a topic (added, drafted, or by a suggestion), a source, an exam, a verdict, a mistake, a room, a debrief.
- **Changed**:
  - A topic's level and dates change on each verdict, following the rules in `lib/mastery.ts` (`applyVerdict`).
  - A mistake's `fixedDay` is set when a later exam fixes it.
  - Exams and rooms are cleared when finished, left or removed with their topic.
- **Deleted**:
  - A field: "Remove this field" (two taps), with all its topics, sources, mistakes and progress.
  - A topic: "Remove" (two taps), with its mistakes and any exam, room or verdict about it.
  - A mistake: "Delete" (two taps).
  - A source: "Remove" (two taps).
- **Exported**: not available in this app.
- **Retention**: kept until deleted. No time limit was found in the files read.

## Links to other apps' data

- **My Path**: the page reads the active path's field name to suggest a field. It does not change the path.
- **Activity log**: see the activity entries above.
- **Scoreboard, Challenges, Expert Answer, Theoretical Questions, MCQ Generator**: not read or written.

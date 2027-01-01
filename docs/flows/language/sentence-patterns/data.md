# Sentence Patterns: data

## 1. Saved pattern (server, `linguistic-patterns`)

- **Name**: generated pattern, cached per topic.
- **Storage**: user data store, file `linguistic-patterns`.
- **Owner key**: the signed-in user, then target language, native language, level and topic (lower-cased and trimmed).
- **Write frequency**: once per topic per pair and level. A fresh pattern replaces the entry for that key.
- **Limit**: 100 entries per file.

Fields (`patternOutputSchema`):

- **pattern**: text, at least one character. The pattern in the target language with `___` for the blank. Set by the model.
- **pattern_reading**: text (empty for Latin script). Set by the model.
- **meaning**: text, native language. Set by the model.
- **explanation**: text, native language, two or three sentences. Set by the model.
- **examples**: list, at least two (the prompt asks for three). Each: **sentence** (text), **reading** (text), **translation** (text, native language). Set by the model.
- **drills**: list, at least three (the prompt asks for six). Each: **cue** (text, native language sentence), **word** (text, target language), **word_reading** (text), **word_meaning** (text, native language), **answers** (list, at least one; every correct way to write the whole sentence, most usual first), **reading** (text).
- **target_language**: text. Added by the app when the pattern is returned. Set by the app.

Example (made-up values, Example):

```
pattern: "___, please."
meaning: "(the thing), please."
explanation: "Use it to ask politely for something in a café."
drills: [ { cue: "A coffee, please.", word: "café", word_meaning: "coffee", answers: ["Un café, s'il vous plaît."], reading: "" } ]
target_language: "French"
```

Lifecycle: created on the first request for a topic; replaced by "Give me a different pattern" (which writes a fresh entry for that key); deleted when the 100-entry limit drops it.

## 2. Form and last result (browser)

- **Name**: saved form and last result.
- **Storage**: browser localStorage, key `linguistic.patterns.v1`.
- **Fields**: **topic** (text, up to 200 characters, the learner's own words), and the last pattern result (the same fields as section 1).
- **Write frequency**: each change of the topic box and each new result.
- Lifecycle: kept until cleared by the browser. The result is shown again on the next visit if the pair still matches.

## 3. Mistakes (server, `linguistic-memory`)

- Written when the learner reveals an answer, or when the AI check says the sentence is wrong.
- Fields: see `../daily-language-lesson/data.md`, section 3. Here: `activity` is `patterns`; `right` is the first accepted answer (up to 500 characters); `wrong` is what the learner typed (up to 500 characters; may be empty on reveal); `note` is the cue.

## 4. Practice entry (server, `linguistic-memory`)

- Written when the drill finishes.
- Fields: `activity` `patterns`; `topic` is the pattern text (up to 200 characters).

## 5. Activity log entry (server, `activity-log`)

- Label **Sentence patterns**; area `language`; proof `session`.

## 6. AI check (not stored)

- The judgement from "Check my version" is shown on screen only and is not saved. Only a wrong verdict adds a mistake.

## Links to other apps' data

- Mistakes and practice are in the shared learner memory, which Daily Language Lesson and Everyday Phrases read.

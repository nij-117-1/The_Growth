# Sentence of the Day: data

## 1. Stored sentences (server, `sentence-of-the-day`)

- **Name**: the day's sentences, per user, newest first.
- **Storage**: user data store, file `sentence-of-the-day`.
- **Owner key**: the signed-in user; each entry has a **key** built from the day (`YYYY-MM-DD`), the target language, the native language, the Situation and the Level (all lower-cased, joined with `|`).
- **Write frequency**: once per key. A second request with the same key returns the saved sentence.
- **Limit**: 60 entries; the oldest are dropped.

Each entry holds: **key** (text) and **result** (the sentence record below).

Fields of the sentence record (`SentenceResponseSchema`):

- **date**: text, `YYYY-MM-DD`. Set by the app.
- **target_language**: text. Set by the app.
- **context_setting**: text, Situation (for example "travel"), or empty on older records. Set by the app.
- **complexity_level**: text, Level (for example "native-level"), or empty on older records. Set by the app.
- **target_sentence**: text. The sentence in the target language. Set by the model. Required.
- **pronunciation**: text, default empty. Set by the model.
- **literal_translation**: text, default empty. Word for word. Set by the model.
- **natural_translation**: text, default empty. Set by the model.
- **grammatical_highlight**: text, default empty. Set by the model.
- **cultural_context**: text, default empty. Set by the model.
- **substitution_options**: list, default empty. Each item is a sentence with a meaning (an older plain text form is still read). Set by the model.
- **practised_on**: text, default empty, `YYYY-MM-DD`. The day the learner marked the sentence practised. Set by the app.

Example (made-up values, Example):

```
key: "2027-01-01|Spanish|English|travel|beginner"
result: {
  date: "2027-01-01", target_language: "Spanish", context_setting: "travel", complexity_level: "beginner",
  target_sentence: "¿Dónde está la estación?", literal_translation: "Where is the station?",
  natural_translation: "Where is the station?", practised_on: ""
}
```

Lifecycle: created on the first request for a key; kept (newest first) until 60 entries exist; the oldest are dropped. The practice mark is changed once, from empty to a date.

## 2. Form and last result (browser)

- **Name**: saved form and last result.
- **Storage**: browser localStorage, key `linguistic.sentence-of-the-day.generate.v1`.
- **Fields**: the form values (Situation and Level; the languages come from the server) and the last sentence record.
- **Write frequency**: on each change and each new result.

## 3. Recall attempt (not stored)

- The typed sentence in "Say it from memory" is held in the page only. It is never saved.

## 4. Mistakes and practice (not written)

- This app writes no mistake and no practice entry. The practice mark above is its only progress record.

## 5. Activity log

- Not written by this app.

## 6. My Words entries (server, `linguistic-words`)

- Written by "Save word". Source `sentence`; meaning is the natural translation (or literal); reading is the pronunciation (up to 500 characters).
- Fields: see `../my-words/data.md`.

## Links to other apps' data

- Saved sentences go to My Words. Nothing else reads this app's data.

# Word of the Day: data

## 1. Daily store (server, `word-of-the-day`)

- **Name**: the day's words, per user.
- **Storage**: user data store, file `word-of-the-day`.
- **Owner key**: the signed-in user, then the day (`YYYY-MM-DD`, the learner's date), then a settings key.
- **Settings key**: a JSON text made from target language, native language, style, theme, special request, and the learner's level (the level is added to the key).
- **Write frequency**: once per day per settings key. A second request with the same key on the same day returns the saved word.
- **Kept**: the most recent 90 days.

Structure: `days` → day → settings key → word.

Fields (`WotdResponseSchema`):

- **word**: text. The word in the target language's script. Set by the model.
- **native_translation**: text, default empty. Translation in the native language. Set by the model.
- **phonetic_and_audio_guide**: text, default empty. How to say it. Set by the model.
- **morphology_breakdown**: text, default empty. How the word is built. Set by the model.
- **primary_definition**: text, default empty. The meaning. Set by the model.
- **the_vibe_check**: text, default empty. When to use it. Set by the model.
- **historical_evolution**: text, default empty. Short history. Set by the model.
- **modern_usage_sentence**: text, default empty. The app sets it to empty text.
- **synonym_web**: list of text, default empty. Related words. Set by the model.
- **date**: text, `YYYY-MM-DD`, optional. Set by the app.
- **target_language**: text, optional. Set by the app.
- **native_language**: text, optional. Set by the app.
- **reading**: text, optional. Romanized reading. Set by the model.
- **example_sentence**: text, optional. The example in the target language. Set by the model.
- **example_translation**: text, optional. Set by the model.
- **masterSubjectId**: text, optional. Not set by this app (no code path found). Older records may have it.

Example (made-up values, Example):

```
word: "木漏れ日"
reading: "komorebi"
native_translation: "sunlight filtering through leaves"
primary_definition: "Light that comes through the gaps in leaves."
example_sentence: "公園で木漏れ日を浴びた。"
example_translation: "I stood in the sunlight in the park."
date: "2027-01-01"
target_language: "Japanese"
native_language: "English"
```

Lifecycle: created on the first "Show today's word" for a day and settings; the same settings return it all day. A new day or new settings makes a new word. The store keeps 90 days; older days are dropped.

## 2. Form and last result (browser)

- **Name**: saved form and last result.
- **Storage**: browser localStorage, key `linguistic.word-of-the-day.generate.v1`.
- **Fields**: the form values (style, theme, special request; languages are not used by the server) and the last result (the fields above).
- **Write frequency**: on each change and each new result.

## 3. Practice feedback (not stored)

- The "Now you use it" feedback is shown only. Nothing is saved.

## 4. My Words entries (server, `linguistic-words`)

- Written by "Save word". Source `word-of-the-day`; meaning is the translation (or the definition when no translation); reading and example are copied.
- Fields: see `../my-words/data.md`.

## 5. Activity log

- Not written by this app.

## Links to other apps' data

- Past words are read only by this app. The saved words go to My Words.
- "Words already given" for the model comes from the daily store (the last 60 words in the same language).

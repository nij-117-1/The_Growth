# Everyday Phrases: data

## 1. Place set (server, `linguistic-situations`)

- **Name**: generated set for one place.
- **Storage**: user data store, file `linguistic-situations`, one entry per key.
- **Owner key**: the signed-in user, then a key from native language, target language, level and place id (lower-cased and trimmed).
- **Write frequency**: once per place per pair and level. A fresh set replaces the saved entry for that key.
- **Limit**: 100 entries per file; the oldest are dropped.

Fields (`SituationSchema` in `lib/situation.ts`):

- **words**: list of 6 to 12 lines. Each line: **text** (1 to 200 characters, target language), **reading** (up to 300 characters; empty for Latin script), **meaning** (1 to 300 characters, native language). Set by the model.
- **phrases**: list of 5 to 10 lines (same shape). Set by the model.
- **replies**: list of 3 to 6 items. Each item has the line fields plus an optional **answer** (same shape): what the learner can say back. Set by the model. Sets saved before `answer` existed still load.
- **signs**: list of 2 to 5 lines (same shape). Set by the model.
- **tip**: text, 1 to 600 characters, in the native language. Set by the model.

Example (made-up values, Example):

```
tip: "Say “please” and “thank you” when you order."
phrases: [ { text: "Un café, s'il vous plaît.", reading: "", meaning: "A coffee, please." } ]
replies: [ { text: "Vous voulez quelque chose à boire ?", reading: "", meaning: "Would you like something to drink?",
             answer: { text: "Oui, un café.", reading: "", meaning: "Yes, a coffee." } } ]
```

Lifecycle: created on the first open of a place; changed only by "Make a fresh set"; deleted when the entry falls out of the 100-entry limit.

## 2. Mistakes (server, `linguistic-memory`)

- Written for each wrong quiz answer.
- Fields: see `../daily-language-lesson/data.md`, section 3. Here: `activity` is `situation`; `right` is the correct line text; `note` is its meaning; `wrong` is the choice the learner made.
- Limit: 200 entries.

## 3. Practice entry (server, `linguistic-memory`)

- Written once when the self-check finishes.
- Fields: `activity` `situation`, `topic` = place id, `times`, `lastAt`, `language`.
- Limit: 300 entries.
- This entry is what marks a place as "Practised" on this page.

## 4. Activity log entry (server, `activity-log`)

- Key `linguistic:situation:<hash of place id>:<date>`; label **Everyday places**; area `language`; proof `session`.

## 5. Saved lines (server, `linguistic-words`)

- Written by "Save word" on a line. Source `engine`. The word's meaning is the line's meaning; the reading is the line's reading (when present).
- Fields: see `../my-words/data.md`.

## Links to other apps' data

- Reads the practice entries (activity `situation` only); Daily Language Lesson writes `trainer` entries, which this page does not count.
- Writes the saved lines to My Words.

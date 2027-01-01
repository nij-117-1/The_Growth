# Sounds and Script: data

## 1. AI notes or chart (server, `linguistic-sounds`)

- **Name**: generated notes (fixed scripts) or chart (other languages).
- **Storage**: user data store, file `linguistic-sounds`.
- **Owner key**: the signed-in user, then target language, native language, level, and either the fixed set id or the word `chart`.
- **Write frequency**: once per set per pair and level; "Regenerate" replaces it.
- **Limit**: 100 entries per file.

Fields, notes (`notesSchema`):

- **notes**: list, one item per character. Each item: **char** (text, copied from the list), **howToSay** (text, one short sentence, native language), **example** (text, a common word), **exampleReading** (text, romanized), **exampleMeaning** (text, native language). Set by the model.
- **pairTips**: list, one item per confusable pair. Each item: **pair** (the two characters, no space), **tip** (text, native language). Set by the model.

Fields, chart (`chartSchema`):

- **title** (text, name of the writing system), **latinScript** (true or false), **groups** (list; each has a **title** and a list of **items**), **pairs** (list of **a**, **b**, **tip**).
- Each item: **char**, **reading**, **howToSay**, **example**, **exampleReading** (empty for Latin script), **exampleMeaning**.

Example (made-up values, Example, notes):

```
notes: [ { char: "か", howToSay: "Say “ka”, like the start of “car”.", example: "かさ", exampleReading: "kasa", exampleMeaning: "umbrella" } ]
pairTips: [ { pair: "ぬめ", tip: "The second one has a loop at the top." } ]
```

Lifecycle: created on the first "Add examples and tips" or "Build my chart"; replaced on "Regenerate".

## 2. Notes or chart in the browser

- **Name**: saved copy for the page.
- **Storage**: browser localStorage, key `linguistic.sounds.v1` (a map of owner keys to the same notes or chart).
- **Write frequency**: after each successful build.
- Fields: as above. Not sent back to the server.

## 3. Group progress (browser)

- **Name**: progress per group.
- **Storage**: browser localStorage, key `linguistic.sounds.progress.v1`, kept per script, pair and level.
- **Write frequency**: once per finished round (not for "Practise the {n} I missed").

Fields (`GroupProgress`):

- **right**: whole number. Right answers in the latest round. Set by the app.
- **total**: whole number. Questions in the latest round. Set by the app.
- **missed**: list of letters missed in the latest round (each letter once). Set by the app.
- **passed**: true or false. Stays true once any round reached 80 percent. Set by the app.

Example (made-up values, Example):

```
"Group 1 (あ row)": { right: 4, total: 5, missed: ["ぬ"], passed: true }
```

Lifecycle: changed after each full round; not deleted by the app. Clearing the browser's data removes it.

## 4. Mistakes (server, `linguistic-memory`)

- Written for each wrong answer in the drill.
- Fields: see `../daily-language-lesson/data.md`, section 3. Here: `activity` is `sounds`; `right` is the letter; `wrong` is the answer typed or picked; `note` is `Reads "<reading>"`.

## 5. Practice entry (server, `linguistic-memory`)

- Written when a round finishes (also for missed-letter rounds).
- Fields: `activity` `sounds`; `topic` is `<script title> (<mode>)`, cut to 200 characters.

## 6. Activity log entry (server, `activity-log`)

- Label **Sounds and Script**; area `language`; proof `session`; key built from the activity and the topic.

## 7. Saved example words (server, `linguistic-words`)

- Written by "Save word" on an example. Source `engine`; meaning is the example meaning; reading is the example reading.
- Fields: see `../my-words/data.md`.

## Links to other apps' data

- Mistakes and saved words are read by My Words.
- Practice entries are part of the shared learner memory that the other Linguistic tools read.

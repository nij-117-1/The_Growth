# Word and sentence of the day
Status: proposed merge G17
Address: `/linguistic/word-of-the-day`
## Purpose
A person opens it for one small new thing a day, and uses it at once.
## What is inside
Tabs, in `?tool=`.
- Word (old `/linguistic/word-of-the-day`, first tab). One word a day, a box to write a sentence with AI feedback, past words and a 7 day strip. Keeps the style and theme choices.
- Sentence (old `/linguistic/sentence-of-the-day`). Guess, study, then say it from memory. Checked in the browser. Keeps "Mark as practised", earlier sentences and the 7 day strip.
## Design
Tabs page (`ToolTabsHub`). See `../changes/DESIGN.md`.
```
Desktop                                  Phone
Daily language   [Word][Sentence]        [Word][Sentence]
┌ choices ──────┬ today's item ─────┐    choices, main button
│ Skill switch  │ practise box      │    today's item
│ 7 day strip   │ Finish panel      │    practise, Finish panel
└───────────────┴───────────────────┘    past items
```
- Shared blocks: Tabs page, Skill switch, Finish panel, Handoff.
- Main button: "Show today's word" or "Get today's sentence".
- Empty: a labelled example word or sentence.
- Loading: "Choosing today's word" or "Choosing today's sentence".
- Error: says what failed and keeps what was typed.
- Done: after a checked sentence or a mark, the Finish panel. Reading alone shows none.
## Flow
- Word: get the word, listen, write a sentence, check it, then "Review saved words".
- Sentence: get it, guess, study, recall, "Mark as practised", Finish panel.
## Connections
- Comes from: the hub `/linguistic`; `linguistic-words.md` when no words are saved; `quest-board.md` or Coach with `?skill=` and `?sub=`.
- Goes to: `linguistic-words.md` (`/linguistic/words`), with saved words.
- Reads: language pair, level and goal; stored past words and sentences; in Skill mode the skill and subskill.
- Writes: source `linguistic`, area `language`.
  - Word: `measured` from the feedback verdict, key `linguistic:wotd:<hash of word>:<day>`. The written sentence is not saved.
  - Sentence: `measured` after a recall check, `self` without one, key `linguistic:sotd:<hash of sentence>`.
- Learning note per finished practice. Time beats.
## Skill and modes
Skill switch and subskill on both tabs, as a theme only. They move no stage. No Practice/Test. A second check of a word counts as another try. "Show the sentence" before checking counts as the answer shown. See XP in `../GAME_RULES.md`.
## If the merge is rejected
Word stays at `/linguistic/word-of-the-day` and Sentence at `/linguistic/sentence-of-the-day`. Each gets the same switch, logging and Finish panel, and both still feed My Words.
## Build
Card W04 in `../STEPS.md`, after S04C and S04D. Guide: `../changes/linguistic.md`, the two sections of these names. Redirects come from S12.
## Done when
- `/linguistic/sentence-of-the-day` opens its tab in one redirect.
- Reading a word gives 0 XP. Writing a checked sentence gives one entry.
- One sentence gives at most one entry.
- The note under the form says what is really sent in each mode.
## Discussion points
- Name. `../MERGE_MAP.md` says "Word and sentence of the day", `../MERGE_DECISIONS.md` says "Daily language". Not decided.
- A mark without a recall check. Current: counts as a tick. Other: require the check.
## Decisions

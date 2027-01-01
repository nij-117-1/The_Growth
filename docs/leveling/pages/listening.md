# Listening
Status: proposed merge G16
Address: `/linguistic/overheard`
## Purpose
A person opens it to train the ear on the language they are learning.
## What is inside
Tabs, in `?tool=`.
- Overheard (old `/linguistic/overheard`, first tab). Hear an announcement or shop talk, pick what to do, then see the words. One question per scene. Keeps the place chips and saving the key phrase.
- Numbers and Time (old `/linguistic/numbers`). Rounds of five heard numbers, prices, times, dates or phone numbers, checked in code. Keeps the optional AI reference and the review of misses.
## Design
Tabs page (`ToolTabsHub`). See `../changes/DESIGN.md`.
```
Desktop                                   Phone
Listening   [Overheard][Numbers]          [Overheard][Numbers]
┌ place ────┬ Play / Play slowly ──┐      place or kind
│ chips     │ question             │      play
│           │ words, Finish panel  │      answer
└───────────┴──────────────────────┘      words, Finish panel
Numbers: drill | reference                drill, then reference
```
- Shared blocks: Tabs page, Finish panel, Handoff.
- Main button: "Start listening", then "Hear another" or "Another round".
- Empty: a labelled example scene, or a spoken example number.
- Loading: "Preparing something to overhear".
- Error: says what failed. A failed save is shown, not silent. No browser voice for the language says how to add one.
- Done: the words are shown after the answer, with the Finish panel.
## Flow
- Overheard: pick a place, listen, answer, read what was said, then "Hear another".
- Numbers: pick a kind, hear five, type each, see the round score, then "Another round".
## Connections
- Comes from: the hub `/linguistic`; `quest-board.md` (`/dashboard`) when a quest names it.
- Goes to: `linguistic-words.md`, when a phrase is saved or a miss is kept.
- Passes: no topic, skill or subskill. The place or kind is picked on the page.
- Reads: language pair, level and goal.
- Writes: source `linguistic`, area `language`, `measured`. One key per scene id (Overheard) and per round (Numbers). Learning notes with the place or kind and what went wrong. Number mistakes stay in learner memory and do not become words.
- Time beats on both tabs.
## Skill and modes
No Skill switch: the place sets the topic and Numbers is a drill made by code. No Practice/Test. Replaying and "Play slowly" are free. The daily repeat cap in `../GAME_RULES.md` applies, and the Finish panel says when it does.
## If the merge is rejected
Overheard stays at `/linguistic/overheard` and Numbers at `/linguistic/numbers`. Each gets its own score logging and Finish panel.
## Build
Card W04 in `../STEPS.md`. Guide: `../changes/linguistic.md`, sections Overheard and Numbers and Time. Redirects come from S12.
## Done when
- `/linguistic/numbers` opens its tab in one redirect.
- A wrong Overheard answer gives the work XP and a right one gives more.
- The fourth scene of a day shows 0 XP with the reason.
- Each finished number round has one entry with its score.
## Discussion points
- Merge. Current: tabs. Other: two pages, as stories and digits train different things.
- Overheard pays at most three scenes a day. Current: the shared repeat cap. Other: a higher cap for one-question tasks, which needs a rule change.
## Decisions

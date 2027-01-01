# /linguistic/sounds
Status: stays as is
Address: `/linguistic/sounds`
## Purpose
A person opens it to learn the letters and sounds of the language.
## What is inside
One page, Sounds and Script, with three views: Letters, Easy to confuse, Practise.
- Letters come in small groups. A "next group" card leads the page.
- Drills: see it and give the reading, or hear it and pick it. Checked in code.
- Keeps group progress in the browser, and the saved AI examples and tips.
## Design
One column on both. See `../changes/DESIGN.md`.
```
┌ Sounds and Script · pair ──────────┐
│ Next group · 2 of 9  [Check these] │
│ [Letters][Confuse][Practise]       │
│ chart or drill                     │
│ round result + Finish panel        │
└────────────────────────────────────┘
```
- Shared blocks: Finish panel, Handoff.
- Main button: "Check these N letters".
- Empty: a language without a built-in set offers "Build my chart".
- Loading: "Building your chart".
- Error: "Could not reach the server. Try again." The letters stay.
- Done: score, missed letters, Finish panel, then the next group.
## Flow
Learn a group, check it, see the misses, practise them or move to the next group.
## Connections
- Comes from: the hub `/linguistic`; `quest-board.md` when a quest names it.
- Goes to: its own next group. Back to the quest board.
- Passes: no topic, skill or subskill.
- Reads: language pair, level and goal; built-in letter sets.
- Writes: `measured`, right out of total, area `language`, source `linguistic`. Misses go to learner memory. Learning note. Time beats.
## Skill and modes
No Skill switch: it is a drill made by code. No Practice/Test. No hints. "Practise the ones I missed" is review, with no XP. Difficulty comes from the CEFR level (map suggested, not decided).
## Build
Card W04 in `../STEPS.md`. Guide: `../changes/linguistic.md`, section Sounds and Script.
## Done when
- A finished round logs its score once.
- A retry of the misses logs nothing new.
- Group progress saved before the change still shows.
## Discussion points
- Log key. Today it is set, mode and day. Current: score each round. Other: keep one entry per set per day. The guide does not fix a new key.
- Progress kept only in the browser. Current: leave it. Other: store it on the server (no step for this).
## Decisions

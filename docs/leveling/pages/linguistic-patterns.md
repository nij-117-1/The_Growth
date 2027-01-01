# /linguistic/patterns
Status: stays as is
Address: `/linguistic/patterns`
## Purpose
A person opens it to make one sentence pattern come easily.
## What is inside
One page, Pattern Drill. No tabs.
- A topic box and common starters.
- The pattern with its meaning, a substitution drill, and examples.
- Code checks first. AI checks a different version on request. Saved patterns are kept.
## Design
See `../changes/DESIGN.md`.
```
Desktop                           Phone
┌ Skill switch ┬ pattern ─────┐   form
│ topic        │ drill        │   then pattern
│ [Show]       │ Finish panel │   drill, Finish panel
└──────────────┴ examples ────┘   examples
```
- Shared blocks: Skill switch, Finish panel, Handoff.
- Main button: "Show pattern", then "Check".
- Empty: an example pattern and starters.
- Loading: "Preparing a pattern".
- Error: says what failed. A failed save shows a message.
- Done: "Drill finished" with score, Finish panel, "Next pattern".
## Flow
Pick or type a topic, read the pattern, answer each cue, see the score, take the next pattern.
## Connections
- Comes from: the hub `/linguistic`; `quest-board.md` or Coach with `?skill=`, `?sub=` and `?topic=`.
- Goes to: its own next pattern. Missed sentences go to `linguistic-words.md` as review words.
- `?topic=` fills the topic box.
- Reads: language pair, level, goal; in Skill mode the skill and subskill.
- Writes: `measured`, right out of total, area `language`, source `linguistic`. Learning note. Mistakes to learner memory. Time beats.
## Skill and modes
Skill switch and subskill: yes, as a theme for the topic. No stage moves. No Practice/Test. "Show answer" counts as not solved. "Drill again" is review, with no XP.
## Build
Card W04 in `../STEPS.md`, after S04C and S04D. Guide: `../changes/linguistic.md`, section Pattern Drill.
## Done when
- A finished drill logs its score once.
- General mode sends no skill name.
- The skill is part of the saved pattern's cache key.
## Discussion points
- "Check my version". Current: free, as an AI check of a correct alternative. Other: count it as another try.
- Theme or proof. Current: theme. Other: let it move a stage for language skills (open question says only the three tests).
## Decisions

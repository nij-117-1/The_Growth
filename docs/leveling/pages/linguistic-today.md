# /linguistic/today
Status: stays as is
Address: `/linguistic/today`
## Purpose
A person opens it for a ten minute round: review, learn one thing, use it.
## What is inside
One page, called Today's Session. No tabs.
- Review: due words from My Words.
- Learn: 3 to 5 phrases for a place.
- Use: a short scene with three answers and a correction each time.
- Wrap up: what was done and what comes back. Progress is kept in the browser.
## Design
One column, same on phone and desktop. See `../changes/DESIGN.md`.
```
┌ Today's Session · language pair ┐
│ For Python | General    Part ▾  │
│ (Review)──(Learn)──(Use)        │
│ current step                    │
│ Finish panel (at the end)       │
└─────────────────────────────────┘
```
- Shared blocks: Skill switch, Finish panel, Handoff.
- Main button: "Start today's session".
- Empty: no language pair asks for one. No due words skips Review.
- Loading: "Loading your session".
- Error: "Could not save today's progress." with retry. The typed answer is kept.
- Done: Finish panel and "What will come back".
## Flow
Start, review, learn, use, wrap up. Any step can be skipped. Skipping all logs nothing. Next step: "Practise a longer conversation".
## Connections
- Comes from: the hub `/linguistic` ("Start today's round"); `quest-board.md` or Coach with `?skill=` and `?sub=`.
- Goes to: `linguistic-roleplay.md` (`/linguistic/roleplay?place=`), and `everyday-language.md` (`/linguistic/everyday?place=`). Passes the place, plus skill and subskill in Skill mode.
- Reads: language pair, level, goal, recent mistakes, due words, practised places.
- Writes: `session`, key `linguistic:trainer:<placeId>:<day>`, area `language`. Word reviews log on their own. Corrections go to My Words. Learning note. Time beats.
## Skill and modes
Skill switch and subskill: yes, as a theme. The place stays and no stage moves. No Practice/Test. No hints or score.
## Build
Card W04 in `../STEPS.md`, after S04C and S04D. Guide: `../changes/linguistic.md`, section Today's Session.
## Done when
- Finishing shows XP once, and a reload adds none.
- Only one Finish panel shows, even with the review step inside.
- In Skill mode the skill and subskill reach the scene and the lesson cache key.
## Discussion points
- Main next step. Current: a longer conversation. Other: more on the same place.
- No score. Current: flat `session`. Other: score the three scene answers.
## Decisions

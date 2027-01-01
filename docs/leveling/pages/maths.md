# Maths
Status: proposed merge G27
Address: `/think/maths`, tabs with `?tool=` (tab ids not named yet)
## Purpose
To get better at maths by topic and by trick.
## What is inside
Tabs.
- Maths track (`/think/maths`): starting check, topics with levels 1 to 3, missed questions come back. Code makes and marks them.
- Maths Coach (`/think/coach`): ask for a trick; AI writes the lesson, code makes questions. Train, test and smart test rounds, saved lessons.
## Design
Blocks: Tabs page, Finish panel (`../changes/DESIGN.md`).
```
Desktop                          Phone
[Maths track|Maths Coach]        [tabs]
 question        | history       question
 answer [Check]                  answer (keyboard must
                                  not cover the question)
```
- Main button: "Check answer".
- Empty: starting check, or ask for a first trick. Loading: the step is named, input stays.
- Error: what failed, what is safe, "Try again". Done: round summary, then Finish panel.
## Flow
Open, pick a topic or lesson, answer the round, read the summary, Finish panel, missed questions or next topic.
## Connections
- Comes from: `think.md` (`/think`), `/practice`, quests and skill boards (`quest-board.md`), search and old addresses.
- Goes to: the next round or the next open quest on `/dashboard`. No skill is passed into the questions.
- Reads: maths progress and saved lessons.
- Writes: `gym:maths:<id>` and `gym:coach:<id>`, proof `measured`, area `mind`, with difficulty and result. Saving a lesson logs nothing.
## Skill and modes
- Skill switch and subskill: none, drills made by code. XP counts for a skill only when its main area is Mind.
- Practice/Test switch: none. The Coach keeps its own "Test" mode.
- Hints: a hinted answer counts half. Rules: `../GAME_RULES.md`.
## If the merge is rejected
Both stay on their own pages with server-side checking, one log entry per round and the Finish panel.
## Build
`../STEPS.md` W01, S12. Guide: `../changes/think.md`.
## Done when
- A finished round gives one entry with a difficulty.
- Answers are checked on the server, not taken from the browser.
- A saved lesson gives no entry; old lessons and progress still open.
- Both tabs open from their direct address.
## Discussion points
- Difficulty of mixed rounds. Proposal: one map in S04D, take the middle level rounded down (suggested, not decided). Other: highest level.
## Decisions

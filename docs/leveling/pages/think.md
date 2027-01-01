# /think
Status: stays as is
Address: `/think`
## Purpose
To start a quick thinking drill or reach the other thinking tools.
## What is inside
A menu with drills.
- Daily Mix (`/think/daily`): a short mixed set.
- Four drills: `/think/pattern-logic`, `/think/spatial`, `/think/numbers`, `/think/focus-memory`. Questions made by code, levels 1 to 5, progress per skill.
- A 14 day practice strip.
- Grouped links: exercises (`/gym/x/[id]`) and the other Think tools.
## Design
Keep the current layout. Drill endings use the Finish panel (`../changes/DESIGN.md`).
```
Desktop                                  Phone
[Today's mix] [4 drills with ladders]    [Today's mix]
Links in 3 columns                       [drills]
                                         [links]
```
- Main button: "Start today's mix" ("Do another mix" once done).
- Empty: a worked example before the first set. The strip is hidden if the practice log cannot be read.
- Loading and error inside a drill: the step is named; "Try again" and input is kept.
- Done: score, Finish panel, answer review.
## Flow
Open, start the mix or a drill, answer, see the score and Finish panel, take the next step.
## Connections
- Comes from: the menu, search, `/practice`, back links on `maths.md` and `judgement.md`, the daily session (`/think/session`, `quest-board.md`).
- Goes to: `riddles-puzzles.md`, `codes.md`, `detective.md`, `judgement.md`, `maths.md`, `timer.md` (`/think/focus-session`), `progress.md` (today `/gym/progress`). Links open in General mode; nothing is passed. Simulator and Battleground (`simulations.md`) are not linked today.
- Reads: drill progress and the practice log.
- Writes: nothing for opening. A finished set writes `gym:think:<id>`, proof `measured`, area `mind`.
## Skill and modes
None. The drills are the same for everyone. No Practice/Test switch and no hints. A set counts for a skill only when its main area is Mind (`../GAME_RULES.md`).
## Build
Finish panel, difficulty on the entry and server scoring for drills: no step yet. Links: S12 only. Guide: `../changes/think.md`.
## Done when
- Every link reaches its app in one step.
- A finished set adds one entry with a difficulty and shows the Finish panel.
- The server scores the set, not the browser.
- If a group is approved, links point to its home with `?tool=`.
## Discussion points
- Who builds the drill changes? Proposal: add `features/gym/think` to W01 (suggested, not decided). Other: a new step.
- Five drill levels against four difficulties. Proposal: one map in S04D (suggested, not decided). Other: drills keep no difficulty and count as Normal.
## Decisions

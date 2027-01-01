# /personal/brain-check-in
Status: stays as is
Address: `/personal/brain-check-in`
## Purpose
To keep your own baseline of memory, speed and reasoning, and compare it over time.
## What is inside
One page, about five minutes.
- Four parts in order: word recall, digit span, matching speed, reasoning. Timed parts can be skipped.
- Past results with trends, a suggested next date, "How the check-in works", and clearing the history.
## Design
Keep as now.
```
Desktop and phone (one narrow column)
Brain check-in
[ Start a new check-in ]  last date, next from
Results and trends
> How the check-in works
```
- Main button: "Start your first check-in", later "Start a new check-in".
- Empty: "No baseline yet", with an example labelled as made-up numbers.
- Loading: "Saving your check-in…". Error: scores stay on the page, "Try saving again".
- Done: "Check-in saved." with the suggested next date. All parts skipped: nothing is saved.
- No Finish panel is planned here.
## Flow
Open, start, do the four parts, save, read results. Stopping early saves nothing.
## Connections
- Comes from: the menu, search, the daily session (`/think/session`, `quest-board.md`). The old `/gym/check` leads here.
- Goes to: no fixed next step today. Nothing is passed.
- Reads: past check-ins.
- Writes: the check-in history, a Mind Gym practice log line, and one activity log entry `gym:check:<id>`, proof `measured`, area `mind`, label `Brain check-in`.
## Skill and modes
None. The scores are one baseline across all skills. No Practice/Test switch and no hints; help would spoil the comparison.
## Build
S02 (rules only), no app step. Guide: `../changes/personal.md`.
## Done when
- One finished check-in logs once; saving again adds nothing.
- Its XP matches `../GAME_RULES.md`. The entry stores no result today, so check what bonus it gets.
- Old history still opens.
## Discussion points
- Is it scored practice or an unscored check-in? Proposal: scored practice, confirm its bonus after S02 (suggested, not decided). Other: `scored: false`.
## Decisions

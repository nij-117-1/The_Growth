# Skill record
Status: proposed merge G02
Address: `/skills/<id>` (new page)

## Purpose
A person opens it to see one skill: how strong they are, what they proved and what is next.

## What is inside
A header (skill, rank, level, time invested, next trial with "See trial") and tabs.
- Overview: trial checklist, weakest parts, last results, starting check offered once.
- Subskills: stage, best stage, last result, weak point, "Practise" and "Test". Add, rename, reorder, merge, archive, bring back, focus, set stage. First built at `/skills/<id>/subskills`.
- Growth: first and latest growth check side by side.
- Trials: checklist, the trial itself (suggested, not decided), earlier trials.
- Milestones, from `/learn/milestones`: "can do" proof, evidence, portfolio.
- Scores, from `/test-yourself/scores`: measures, results, best, trend, CSV.
- Practice, from `/organise/practice-log`: sessions, round timer, insights.
- Skill tree: the skill's tree.
- The Edge, `/gym/edge`: stays as practice. Its bars, clock and checks serve trials. Earlier lines are kept.
- Choose a skill, `/work/career/choose`: not a tab. It becomes the empty state of [skills](skills.md).

## Design
Rules: "Subskills", "Ranks", "Trials", "Growth check" in [GAME_RULES](../GAME_RULES.md). Looks: "Skill record", "Subskill list", "Trial checklist", "Rank badge" in [DESIGN](../changes/DESIGN.md). Shared: Tabs page (scrolling bar), Handoff, Practice/Test clock.
```
Desktop                                   Phone
(ring D) Python  Level 12  Time 14 h      (ring D) Python
Next: trial C            [See trial]      Level 12, 14 h
| Overview | Subskills | Growth | ... |   [See trial]
[ tab content ]                           | tabs scroll > |
                                          [ cards ]
```
- Main button: "Start trial" when all lines are met, otherwise the first missing action.
- Empty: "No parts yet. Add one" in Subskills. Each tab has its own example.
- Loading: names the step. Error: says what failed and what is safe.
- Done: a passed trial shows the new rank. Rank S: "No further trials."

## Flow
1. Open a skill from [skills](skills.md).
2. Read the header and what is missing.
3. Follow a link: practise or test a part, or take a trial.
4. Finish there. The Finish panel offers "See skill record".

## Connections
- Comes from: [skills](skills.md), [quest-board](quest-board.md), [profile](profile.md), level-up message.
- Goes to, with `?skill=<id>` and `?sub=<id>`:
  - [test](test.md) `/test-yourself/mcq`, [test-yourself-mastery](test-yourself-mastery.md) `/test-yourself/mastery`.
  - Practice apps named by a trial or subskill line, and [learn-knowledge-map](learn-knowledge-map.md).
  - [goals](goals.md) `/path/map` when Scores has no path.
- Reads: skill, activity log, time log, subskills, learning notes, milestones, scores, practice sessions, growth checks, trials.
- Writes: subskill list and stages; deleted notes; each tab's own data as today. Passing logs `trial:<skillId>:<rank>`, proof `measured`. Viewing gives no XP.
- From retired pages: `/gym` does not lead here. Only `/gym/edge` does. `/path` does not lead here either; see [quest-board](quest-board.md).

## Skill and modes
One skill, from the address, so no Skill switch. "Practise" and "Test" open the app in that mode. Trials have a server clock and no hints, are judged by AI and say so. Setting a stage by hand gives no XP and no trial credit. Another user's id gives "not found".

## If the merge is rejected
The record still exists (S08). Practice log, Milestones, Scoreboard and The Edge keep their pages. The record shows a summary of each and links to it. Choose a skill stays a Career tab, see [career](career.md).

## Build
Steps F2, S04B, S04D, S07, S07A, S08 in [STEPS](../STEPS.md). Guides: [core](../changes/core.md), [daily](../changes/daily.md), [learn](../changes/learn.md), [remember-test](../changes/remember-test.md), [work-money](../changes/work-money.md).
The Edge's XP has no step yet.

## Done when
- [ ] Every tab opens from its direct address.
- [ ] Subskill stage tests pass and renaming keeps history.
- [ ] An unmet trial line always has a link that does it.
- [ ] Another user's skill id gives "not found".
- [ ] With G02, each old page is fully usable here and its address redirects in one step.
- [ ] Old sessions, milestones, scores and Edge lines still open.

## Discussion points
- Eight tabs: scrolling tab bar. Other: fewer tabs, with Milestones and Scores together.
- Scores belong to a My Path, not a skill: show the scores of the linked path (suggested, not decided). Other: leave Scoreboard separate.
- The Edge: log each judged bar for XP (suggested, not decided). Other: no XP, as today.
- Trials: run in the Trials tab (suggested, not decided). Other: their own address.
- Rank badge: build in S08, style in S13 (suggested, not decided). Other: text only until S13.

## Decisions

# Skills list
Status: stays as is (existing page with new work)
Address: `/skills`

## Purpose
A person opens it to add, choose and manage their skills.

## What is inside
No tabs. One list.
- A card per skill: name, rank badge, time invested, link to its record and "Subskills".
- Add, edit, make active, delete, archive and bring back. Up to 50 skills, one active.
- Skill form: name, kind, goal, level, limits, and a new optional main area, with a suggestion.
- Skill Guide, new: ask, suggest at most three, shape, apps, start.
- Empty state "Choose a skill". With G02 it holds the chooser from `/work/career/choose`.

## Design
Rules: "Adding a skill", "Active apps of a skill", "Which skill gets the XP" in [GAME_RULES](../GAME_RULES.md). Looks: "Skill record" and "Rank badge" in [DESIGN](../changes/DESIGN.md).
```
Desktop                                Phone
Skills        [Help me choose] [New]   Skills
[ (D) Python  ] [ (E) Guitar ]         [Help me choose] [New]
[ 14 h, Active] [ 3 h        ]         [ (D) Python ]
                                       [ (E) Guitar ]
```
- Main button: "New skill" when the list is empty, otherwise open a card.
- Empty: "Choose a skill", "New skill", "Help me choose".
- Loading: card skeletons. Error: say the list could not be loaded; never show it as empty.
- Done: the new skill appears and the first daily plan is offered.

## Flow
1. Open and pick a skill, or add one by hand (works without AI).
2. Or use the Skill Guide. Nothing is saved until the person confirms.
3. Confirm apps, then the optional starting check.
4. Next step: today's quests.
With three or more skills in use, it offers to archive one first and does not refuse.

## Connections
- Comes from: main menu; account menu "Manage skills"; [quest-board](quest-board.md) "Add a skill"; [profile](profile.md); [goals](goals.md) after a goal.
- Goes to: [skill-record](skill-record.md) `/skills/<id>` and `/skills/<id>/subskills`; [quest-board](quest-board.md) `/dashboard?view=skill`; [learn-knowledge-map](learn-knowledge-map.md) for trees.
- Passes: the skill id.
- Reads: skills, activity log, time log, trials.
- Writes: skills, main area, archived state, active apps chosen in the guide. No XP. Archiving keeps log, rank and work.

## Skill and modes
None. This page manages skills, so no Skill switch, Practice/Test or hints.

## Build
Steps F2, S04, S06A, S08, S08A in [STEPS](../STEPS.md). Guides: [core](../changes/core.md), [work-money](../changes/work-money.md).

## Done when
- [ ] Rank and time on a card match the skill record.
- [ ] Leaving the guide half way saves nothing.
- [ ] Adding by hand works without AI.
- [ ] Old skills without a main area still work.
- [ ] Archiving and restoring loses nothing.
- [ ] Starter packs each hold a Practise and a Prove app.

## Discussion points
- Limit on skills in use: advise after three. Other: a hard limit, which the rules do not allow today.
- Delete beside Archive: keep both. Other: archive only.
- Chooser as the empty state: only with G02. Other: a link to it in Career.
- Rank badge: build in S08, style in S13 (suggested, not decided). Other: text only until S13.

## Decisions

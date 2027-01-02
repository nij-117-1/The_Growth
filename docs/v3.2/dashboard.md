# v3.2 dashboard

Status: this is the main dashboard at `/dashboard`. `/dashboardv2` redirects there, and `/dashboard/skills/<id>` is one skill. The old "By skill" view is no longer routed.

The first screen built in v3.2. A proposal. Desktop only, and it must fit 1366 by 768 without scrolling the page. Phone layouts keep working.

## What it answers

1. What level am I?
2. What do I do today?
3. How are my skills going?
4. Where do I go next?

## Layout

```
+--------------------------------------------------------------+
| Level 4   [=====-----]  120 XP to level 5      Goal: ...     |
+---------------------------+----------------------------------+
| Today                     | My skills                        |
|  next step  [ Start ]     |  Python       Level 3   [Open]   |
|  item                     |  Thai boxing  Level 1   [Open]   |
|  item                     |  [ Add a skill ]                 |
+---------------------------+----------------------------------+
| Areas: the level of each area                                |
+--------------------------------------------------------------+
| Apps: Test, Learn, Practice ...            [ All apps ]      |
+--------------------------------------------------------------+
```

Long lists scroll inside their own panel.

## What is on it, and when

A part appears only once it works. No empty boxes for future features.

From the first version:

- Overall level and XP to the next level (worked out today).
- Goal.
- Today's next step and list.
- Skills with their level.
- Links to apps.

Added as each is built:

- Area levels (XP rules).
- Skill or General switch.
- Subskills and their stages, inside a skill.
- Rank and "next trial" on each skill.

## What leaves the first screen

Tasks, promises, body, feelings, the assistant box and the quote move to their own pages or a side panel. Account notices, such as "change your password" and "AI is not set up", stay.

## One skill

"Open" shows that skill on the same screen layout: level, subskills, rank and its apps. This replaces today's "By skill" view. The apps and agents a person picked for a skill are kept.

## Done when

- [ ] It fits 1366 by 768.
- [ ] Every number comes from the activity log, and matches it.
- [ ] Empty, loading and failed-to-load states are shown.
- [ ] A person with no skills can add one from here.
- [ ] Checked on a phone width.

# Skill working standard

This is how a skill works in the Growth app, and how the Overview reports it. The code that enforces
these rules is named in each section, so change the rule and the code together.

## What a skill is

A skill is a master subject: one thing the person is learning or training, such as Guitar or
Karate. Each skill has a kind (knowledge, creative, physical or mixed), an optional goal and a
learner profile. Skills are stored per person and never shared (`features/master-subject`).

## Where a skill's work lives

- **By skill** (`/dashboard?view=skill`): one board per skill. It holds only the apps and agents the
  person picked for that skill. Tasks and Notes are on every board.
- **Overview** (`/dashboard?view=overview`): every skill at a glance (below), then Personal and
  General apps. The Think, Communicate, Language, Create, Learn, Remember, Test yourself, Wellbeing,
  Work and money, and Organise categories are not on the Overview. Their apps are on the skill boards.
- **Personal** and **General** apps belong to the person, not to a skill, so they are never offered
  on a skill board (`GENERAL_CATEGORIES`, `forSkillBoard`).

## What counts as work

Every completed piece of work is an activity entry, tagged with the skill in use when it happened.

| Proof | Meaning | XP |
| --- | --- | --- |
| measured | A result that was measured, such as a score or a time | 30 |
| session | A completed practice session | 20 |
| self | The person says they did it | 5, up to 30 XP a day |

Entries from before skills existed count for the first skill (`inMasterSubjectScope`).

## Skill status

Status comes from the latest entry in a skill's own log (`skill-status.ts`).

| State | Rule | Label on screen |
| --- | --- | --- |
| new | no entries | Not started |
| active | last work within 7 days | Active |
| resting | last work 8 to 21 days ago | Resting |
| idle | last work more than 21 days ago | Idle |

If the activity log cannot be read, the status is unknown and the Overview says so. It does not show
a skill as new.

## Level

Level comes from total XP (`levelFor` in `activity-log/lib/xp.ts`). Level 2 starts at 100 XP.

## Overview rules

- The skill panel lists every skill with its status, work this week, last work day, level and goal.
- Text carries the status, not colour alone.
- A skill with no entries shows "None yet" and "–" rather than zero.
- With no skills, the panel links to the master subject chooser (`/learning`).

## Checks

- `skill-status.test.ts`: the state bands and their edges.
- `skill-overview.test.ts`: one row per skill, unknown status when the log fails.
- `catalog.test.ts`: which apps each skill board offers.

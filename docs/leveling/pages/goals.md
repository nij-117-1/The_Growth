# Goals
Status: proposed merge G04
Address: `/tasks/promise-land`

## Purpose
A person opens it to see what they are aiming for, the way there, and what they promised.

## What is inside
Tabs.
- My goal: the goal form from `/start` opens from here (goal, minutes a day, kind of field; saves a path and a skill).
- Path, from `/path/map`: stages and checkpoints, tick, edit, redraft with AI, switch or delete paths. `/path/map/new` opens from here.
- Promises to me, from `/tasks/promise-land`: goals and promises to yourself, random draw, progress counts, path goals, "Make a task".
- Promises to others, from `/personal/promises`: write, check weekly, mark kept or missed.

Every store stays in its own format.

## Design
Looks: "Tabs page" in [DESIGN](../changes/DESIGN.md). Shared: Tabs page.
```
Desktop                                  Phone
Goals                                    Goals
| My goal | Path | To me | To others |   | tabs >      |
[ form and list        ] [ draw     ]    [ form      ]
                                         [ draw      ]
                                         [ list      ]
```
- Main button: the tab's add or save action. On Path, the next checkpoint.
- Empty: My goal offers "Set my goal". Path without a goal points to the form.
- Loading and error per tab. A failed save keeps typed text.
- Done: a ticked checkpoint or kept promise is marked. Calm wording for missed ones.

## Flow
1. Set a goal, or pick a tab.
2. Tick a checkpoint, draw a promise, or answer a weekly check.
3. Next: make a task, or return to today's quests.
After saving a new goal the app offers the next setup parts: apps, starting check, first daily plan.

## Connections
- Comes from: main menu; [quest-board](quest-board.md) main quest and open goals; `/start` ([system-pages](system-pages.md)).
- Goes to: [tasks](tasks.md) `/tasks` with a task made from a goal; [quest-board](quest-board.md); [skills](skills.md) `/skills` after a goal creates a skill; `/path` session ([quest-board](quest-board.md)); [path-coach](path-coach.md) `/path/coach`; [career](career.md) `/path/known`.
- Reads: goals, promises, paths, active skill.
- Writes: the same stores. Log: "Path checkpoint" `path-checkpoint:<id>`, tick, the same key from map and session. "Kept a promise" `tools:promise:<id>`, tick, removed if reopened or missed. Promises to yourself log nothing; a task made from one logs as a task.

## Skill and modes
None. Nothing is trained or tested here, so no Skill switch, Practice/Test or hints. Saving a goal makes its skill active.

## If the merge is rejected
Promise Land, Promises and Path map keep their own pages and stores. Promise Land still makes tasks. The map still feeds Today's main quest and logs checkpoints. `/start` stays the goal form.

## Build
Steps S01, S06A and W07 in [STEPS](../STEPS.md). Guides: [core](../changes/core.md), [daily](../changes/daily.md), [personal](../changes/personal.md).
Logging ticks from the map has no step yet (W07 owns the folder but does not name it).

## Done when
- [ ] Every saved goal, promise and path still shows.
- [ ] Ticking a checkpoint on the map and on `/path` gives one log entry.
- [ ] A kept promise logs once.
- [ ] "Make a task" adds it to Today.
- [ ] Old addresses redirect to the right tab in one step.

## Discussion points
- Promises to other people: a tab here. Other: keep their own page, since they are about people.
- Opening tab: My goal. Other: Promises to me, as the home page shows today.
- Menu area for Goals: under Tools (suggested, not decided). Other: under Skills.
- Kept goals and XP: no XP (suggested, not decided). Other: count as a tick.

## Decisions

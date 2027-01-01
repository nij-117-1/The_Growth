# Progress
Status: proposed merge G03
Address: `/growth`

## Purpose
A person opens it to answer: how am I doing?

## What is inside
Tabs.
- Overview, `/growth` (today "My Growth"): seven-day strip, today's rows, last 7 days, totals.
- Time, new: time invested today, this week, per skill, per app, total hours per skill.
- Log, from `/personal/log`: totals, calendar, timeline, `source` and `area` filters.
- Weekly review, from `/personal/review`: this or last week, the facts, one change. Keeps `?week=` and past reviews.
- Mind Gym trends, from `/gym/progress`: last 4 weeks beside the 4 before, and "Delete progress history". [MERGE_MAP](../MERGE_MAP.md) moves it in; the G03 decision row does not name it.

## Design
Looks: "Time display" and "Tabs page" in [DESIGN](../changes/DESIGN.md). Shared: Tabs page.
```
Desktop                                   Phone
Progress                                  Progress
| Overview | Time | Log | Review |        | tabs >      |
[ week strip    ] [ totals      ]         [ week strip ]
[ today's rows  ] [ last 7 days ]         [ today      ]
                                          [ totals     ]
```
- Main button: none on Overview. "Save" on Weekly review.
- Empty: "No time yet. It starts when you practise." The log says ticking a task adds a line (true after S01).
- Loading: skeleton per tab. Error: says what could not be loaded, never zero.
- Done: a saved review shows in past reviews.
- Charts have the same numbers as a list. No targets, no "less than last week".

## Flow
1. Open Progress. Overview shows first.
2. Switch to Time, Log or Weekly review.
3. In Weekly review, pick one change and save.
4. Next step: back to today's quests.

## Connections
- Comes from: main menu; [quest-board](quest-board.md) status window "Open log" and weekly review due.
- Goes to: [quest-board](quest-board.md) `/dashboard`; [skill-record](skill-record.md) `/skills/<id>` from per-skill rows; [settings](settings.md) `/settings/account` to turn time tracking on; [goals](goals.md) `/path/map`.
- Passes: log filters, `?week=`, skill id.
- Reads: activity log, time log, drill results, weekly reviews, tasks, habits, goals.
- Writes: the weekly review only. It gives no XP.

## Skill and modes
None. It covers all skills. No Practice/Test and no hints, because nothing is trained here. Unscored entries show with 0 XP, not hidden.

## If the merge is rejected
`/growth` has Overview and Time only and keeps its buttons to `/personal/log` and `/personal/review`. Both stay as their own pages with the same data. `/gym/progress` stays and is linked from Progress.

## Build
Steps S01, S02, S03, S10, S12 in [STEPS](../STEPS.md). Guides: [core](../changes/core.md), [personal](../changes/personal.md), [daily](../changes/daily.md).

## Done when
- [ ] Time tab hours equal logged plus active minutes for a test account with known data.
- [ ] A ticked task appears in the Log and an unscored entry shows 0 XP.
- [ ] Old filter and `?week=` links still work.
- [ ] Old reviews still show. An unreadable file never shows an empty form.
- [ ] Drill trends and their delete button still work.

## Discussion points
- `/gym/progress`: a `yes` to G03 includes it (suggested, not decided). Other: it stays a separate page.
- Progress has its own "next step": drop it and point to quests (suggested, not decided). Other: keep both.
- Where drill trends sit: a section of Overview. Other: their own tab.

## Decisions

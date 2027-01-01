# Habits
Status: proposed merge G06
Address: `/tasks/daily-schedule`

## Purpose
A person opens it to do and track what repeats.

## What is inside
Tabs.
- Schedule, `/tasks/daily-schedule`: repeating tasks in time order, with its views Today, Dashboard and Manage. The last seven days can be filled in. Detail page `/tasks/daily-schedule/[id]`: streaks, rates, charts.
- Counters, `/tasks/counters`: tap counters with targets and streaks, and countdown timers that ring while the app is open.

Countdowns move to [timer](timer.md) only if G07 is also approved. Old `/habits` and `/tasks/habits` addresses keep redirecting here.

## Design
Looks: "Tabs page" in [DESIGN](../changes/DESIGN.md). Shared: Tabs page.
```
Desktop                                 Phone
Daily Schedule                          Daily Schedule
| Schedule | Counters |                 | Schedule | Counters |
[ today's rows   ] [ quick add ]        [ today's rows ]
                                        [ quick add    ]
```
- Main button: tick on a row; "Add" to create.
- Empty: one example habit or counter with the add form.
- Loading: skeleton rows. Error: what failed and what is safe. A failed log write never fails the save.
- Done: the row is ticked or the target reached. The list starts fresh at midnight. Missed items are not shown as failures.

## Flow
1. Open and see today's rows.
2. Tick a habit or tap a counter.
3. The habit tick is recorded. Next: back to Today.

## Connections
- Comes from: main menu; [quest-board](quest-board.md) Duty quest and habits row; the Habit agent in [agents-and-chat](agents-and-chat.md).
- Goes to: [quest-board](quest-board.md); the habit detail page; [timer](timer.md) for countdowns if G07 is approved.
- Reads: habit store and counter store.
- Writes: "Habit" `habit:<id>:<day>`, area `discipline`, tick. Unticking removes it; deleting a habit keeps past days. Counters and countdowns log nothing.

## Skill and modes
None. A habit is a tool: no Skill switch, Practice/Test, hints, Finish panel or time beat. A tick is 5 XP within the daily tick limit in [GAME_RULES](../GAME_RULES.md).

## If the merge is rejected
Daily Schedule and Counter & Countdown keep their own pages and stores. The schedule still logs ticks and feeds the Duty quest. The counters page can still lose its countdowns to the timer under G07.

## Build
Steps S01 and W07 in [STEPS](../STEPS.md). Guide: [daily](../changes/daily.md).

## Done when
- [ ] A tick on screen and the same tick in chat give one entry.
- [ ] Saved habits, counters and running timers open unchanged.
- [ ] Countdown alerts still ring.
- [ ] `/tasks/counters` redirects to the right tab in one step (with G06).
- [ ] A tick on the detail page gives the same single entry.

## Discussion points
- Tabs inside tabs (the schedule has its own views): keep both levels. Other: one bar with four tabs.
- G06 without G07: countdowns stay on the Counters tab (suggested, not decided). Other: leave the counters page unmerged.
- Counter targets and XP: none (suggested, not decided). Other: count a reached target as a tick.

## Decisions

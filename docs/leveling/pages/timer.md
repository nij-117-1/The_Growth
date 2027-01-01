# Timer
Status: proposed merge G07
Address: `/think/focus-session`

## Purpose
A person opens it to time one stretch of work.

## What is inside
Choose first: one card per mode. `?tool=` opens a mode directly. Each mode keeps its own save action and history.
- Focus, `/think/focus-session`: one task, 10 to 45 minutes, count distractions, say how it went. Recent sessions and week summary.
- Exercise, `/personal/body/timer`: preset work and rest routines with sound. `?preset=` picks one. Tap to save the minutes.
- Rounds: the practice round timer, see the Practice tab in [skill-record](skill-record.md).
- Countdown: the countdown half of `/tasks/counters`, see [habits](habits.md). Rings while the app is open.

## Design
Looks: "Choose-first page" in [DESIGN](../changes/DESIGN.md). Shared: Choose-first page, Finish panel.
```
Desktop                              Phone
Timer                                Timer
[Focus] [Exercise] [Rounds] [Count]  [ Focus     ]
                                     [ Exercise  ]
Inside a mode:                       [ Rounds    ]
< Timer                              [ Countdown ]
[ large clock ] [ history ]          clock first, history below
[ Start ]
```
- Each card: name, one line, an example, "Last used". Nothing is preselected.
- Main button: "Start", then "Save".
- Empty: history shows one example row. The choice page has no empty state.
- Loading: history only. Error: "could not be saved", with the minutes kept to retry.
- Done: Focus and Exercise show the Finish panel. Exercise uses the calm look.

## Flow
1. Choose a mode, or arrive with `?tool=`.
2. Set the task or routine and start.
3. Stop and save. The Finish panel offers the next open quest.

## Connections
- Comes from: main menu and search (each mode by name); [quest-board](quest-board.md); [body](body.md) `/personal/body` with `?preset=`; [habits](habits.md).
- Goes to: [quest-board](quest-board.md); back to [body](body.md) after exercise.
- Reads: recent focus tasks, routine presets, saved countdowns.
- Writes: Focus `gym:focus:<id>`, session, flat, with minutes. Exercise `body-move:<id>`, with minutes, tick today, session in W08 (suggested, not decided). Rounds use the practice log's save. Countdown logs nothing. Deleting a session removes its XP.

## Skill and modes
None. No Skill switch, subskill, Practice/Test or hints: these are clocks, not tests. XP goes by the main area rule. Modes that log minutes send no time beat, so time counts once. Time gives no XP.

## If the merge is rejected
Focus session and Exercise Timers stay separate pages. The round timer stays in the practice log. Countdowns stay on `/tasks/counters`. Focus and Exercise still get the Finish panel and count their own minutes.

## Build
Steps S03, W07, W08 in [STEPS](../STEPS.md). Guides: [think](../changes/think.md), [personal](../changes/personal.md), [daily](../changes/daily.md).

## Done when
- [ ] One saved session shows once in the log and once in time.
- [ ] Deleting a focus session removes its XP.
- [ ] `?preset=` still works after the move.
- [ ] Running countdowns and saved history open unchanged, and alerts ring.
- [ ] Old addresses open their mode in one redirect.

## Discussion points
- Whether to merge: one timer (G07 is marked Unsure). Other: focus and exercise are different moods, keep apart.
- Rounds mode: link to the same round timer as the skill record (suggested, not decided). Other: move it here only.
- Countdown when G06 is approved but not G07: stays with counters (suggested, not decided).

## Decisions

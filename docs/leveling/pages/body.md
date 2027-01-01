# Body
Status: proposed merge G30
Address: /personal/body

## Purpose
A person opens it to look after sleep, movement and daily care, and to see how hard to make today.

## What is inside
Tabs. The page opens on Body.

- Body: `/personal/body`. Suggestion for today, 7-day strip, water and plate habits, movement, start check, age group and data delete.
- Sleep: `/personal/body/sleep`. Log a night, 4-week trend, bedtime, wind-down ticks, weekly experiment.
- Body and recovery: `/path/recovery`. Daily check (no AI), advice, week view, history with edit and delete.

Exercise Timers, `/personal/body/timer`, is not part of this merge. It is in timer.md (G07). Stored files stay as they are.

## Design
Tabs page (`ToolTabsHub`) in the calm variant (`../changes/DESIGN.md` section 3).

```
Phone                   Desktop
┌ Body ────────────┐    ┌ Body ────────────────────────┐
│ [Body][Sleep][..]│    │ [Body][Sleep][Recovery]      │
│ For today [Start]│    │ For today            [Start] │
│ Sleep Water Move │    │ Sleep | Water | Food | Move  │
│ 7 days           │    │ 7 days                       │
│ Sleep card       │    │ Sleep card   | Water, food   │
│ Water, movement  │    │ Movement     | Start check   │
└──────────────────┘    └──────────────────────────────┘
```

- Main button: "Start" on the suggestion for today.
- Empty: cards say "not logged yet" and give an example.
- Loading: keeps typed input. A failed read shows an error page, never an empty log.
- Error: says what failed and that the answers are still there.
- Done: "Saved." Only a saved movement entry shows the Finish panel, without a level-up flourish.
- Keep the safety text and the data text.

## Flow
1. Open and read the suggestion for today.
2. Start it: a timer routine, a walk to log, the start check, or rest.
3. Log sleep, water, habits or movement.
4. Next step offered: the Finish panel after movement, otherwise the next suggestion or Today.

## Connections
- Comes from: `/dashboard` (quest-board.md) body section. Comes from `/personal/body/timer` (timer.md), which saves minutes through Body's move action.
- Goes to: `/personal/body/timer?preset=<routine>` (timer.md), passing the routine.
- Goes to: `/personal/food-diary` (food.md), nothing passed.
- Goes to: `/tools/reminders` (tasks.md, old reminders address), nothing passed.
- Goes to: `/path` from a saved recovery check, and `/personal/feel/stress` (feel.md) from the recovery view. Nothing passed.
- Reads: the body document and the recovery day logs.
- Writes: saved nights also copy sleep hours into the recovery day log. Low energy or pain today makes the Growth quest light (quest-board.md).
- Writes log: `body-move:<id>` (with minutes, `session`, 20 XP). `body-check:<day>`, `body-sleep:<night>` and `body-log:<day>` are `scored: false`. Water, habits, wind-down and experiment ticks log nothing. No learning notes.
- Time: exercise logs its own minutes, so no active minutes are added for it.

## Skill and modes
None. No skill switch, subskill, Practice/Test or hints: this is health. Limits such as an injury go to AI only where physical practice is planned (`../GAME_RULES.md`).

## If the merge is rejected
Body, Sleep and Body and recovery stay separate pages. Body still links to both. Sleep hours are still copied to the recovery log. The same log rules apply.

## Build
- `../STEPS.md`: S02 (unscored), S06 (light quest), W08 (session entry, Finish panel, merge).
- Guide: `../changes/personal.md`, body sections, and `../changes/core.md`, `/path/recovery`.

## Done when
- A movement entry logs once, shows the panel and gives the flat 20. Deleting it removes it.
- A night, a body check and a recovery check show in the log with 0 XP.
- Saving a night again adds no second entry.
- All three tabs work from direct and old addresses.
- Older days keep their old XP total.

## Discussion points
- Two checks. Body has a start check and the recovery tab has a daily check. Proposal: keep both, as no feature is lost. Other: join them later.
- Calm look on Body. Proposal: yes (suggested, not decided in the open questions; DESIGN.md already says so). Other: the normal look.
- Finish panel for exercise. Proposal: show it (DESIGN.md). Other: just "Saved."
- When exercise becomes `session`. Proposal: in W08 (suggested, not decided). Other: earlier, in S02.
- Menu place. Proposal: reached from Today (suggested, not decided). Other: under Tools.

## Decisions

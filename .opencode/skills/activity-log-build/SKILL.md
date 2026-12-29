---
disable-model-invocation: true
name: activity-log-build
description: BUILDS the activity log. To check it use activity-log-check. Builds the Growth app's activity (work) log, its overview dashboard in My Growth, and the optional Quest view (leveling, XP, stats, daily quests) that users can switch to from the Classic view. Use when the user asks for a work log, activity logger, action tracking, a logger dashboard or overview, gamification, "solo leveling" style, XP, levels, stats, or a view switch in this app, even if they only name one of these. To check whether this already exists, use activity-log-check instead.
---

# Activity log, overview, and Quest view

## The idea
Record what a person actually did, once. Show it as a plain overview. A game view is only a second way of reading the same record, so switching views never loses or changes anything.

```
Tasks, Habits, My Path, Mind Gym
        |  record a completion
        v
   activity log  -->  Classic view (default): counts, calendar, timeline
                 -->  Quest view: XP, level, stats, daily quests
```

## Before writing code
1. Read `webui/AGENTS.md` and follow it (data storage, auth, UI rules, verification).
2. Read `references/requirements.md`. It is the definition of done, shared with `activity-log-check`.
3. Run `activity-log-check` to see what already exists, and build only what is missing.
4. Build one phase at a time and stop after each for the user to try it. Mixing logging and game rules makes wrong numbers hard to trace.

## The log already exists
The store, overview page (`/growth/log`) and Classic/Quest switch live in `webui/src/features/activity-log/`. Read its `README.md` first: it shows how an app connects with `recordActivity` and `removeActivity`. Do not build a second log. Entry fields are in `types.ts`.

## Connecting apps
Connect one app at a time, then run `activity-log-check`.

Where completions happen (confirm each before hooking in, since code moves):

| Source | Look at (under `webui/src/features/`) | Key | Area, proof |
|---|---|---|---|
| Tasks | `tools/tasks/actions.ts` (`completedAt`, `lastDoneAt`) | `task:<id>:<day>` | discipline, self |
| Habits | `tools/daily-schedule/actions.ts` | `habit:<id>:<day>` | discipline, self |
| My Path | `path/today/` (done entries) | `path:<pathId>:<checkpointId>:<day>` | craft, session |
| Mind Gym rounds | `gym/practice/lib/store.ts` | `gym-round:<at>` | mind, measured |
| Mind Gym attempts | `gym/lib/store.ts` | `gym-attempt:<id>` | mind, session |

Things that are easy to get wrong:
- **Whole-document saves.** Habits (and parts of Tasks) write the entire document. Compare the stored version with the new one on the server to find what became done or undone. Never accept log entries from the client.
- **Unticking.** Remove the entry with that key. Ticking again recreates it, so nothing counts twice.
- **Deleting a task or habit later** keeps its past entries. The work still happened.
- **A failed log write must not fail the user's save.** Log the error; the backfill can repair it.
- **Master subject.** The log covers all subjects, so totals never drop when someone switches subject.
- **Privacy.** Do not log emotional check-ins, chat text, notes, or reflections. No AI call is needed anywhere in this feature.

**Backfill:** import past completions that have a saved date, using the same keys so it is safe to run twice. Checklist ticks without a date stay out; do not invent dates.

## Changing the dashboard
Keep these rules: Classic is the default and both views read the same log. XP is calculated in `lib/xp.ts`, never stored. No XP loss, punishment, public leaderboard, random rewards or XP for opening pages. Original names and art only, nothing from Solo Leveling. Ranks, trials and a tower view are later work; ask first.

## Finish
Add `node:test` tests for the pure logic (dedupe, untick, backfill twice, XP cap, level boundaries), run `npx tsc --noEmit -p .` from `webui/`, then run `activity-log-check` and report its result.

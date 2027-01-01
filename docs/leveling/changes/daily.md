# Daily: Mind Gym, habits, tasks, practice log and boxing

- **Area:** the things done day to day. Routes: `/gym`, `/gym/edge`, `/gym/progress`, `/gym/work`, `/gym/x/[id]`, `/habits`, `/habits/[id]`, `/organise/practice-log`, `/tasks`, `/tasks/counters`, `/tasks/daily-schedule`, `/tasks/daily-schedule/[id]`, `/tasks/habits`, `/tasks/habits/[id]`, `/tasks/promise-land`, `/tasks/reminders`, `/wellbeing/martial-arts`.
- **Common changes:**
  - Task, habit, goal and timer pages are tools. They get no skill switch, no Practice/Test switch and no Finish panel. They also send no Time beat.
  - Ticks are `self`: 5 XP, at most 30 a day for all ticks together (`features/activity-log/lib/xp.ts`).
  - A failed log write never fails the person's save.
  - No merge is approved. Every Decision cell in `../MERGE_DECISIONS.md` is empty.
  - Moved addresses get a redirect in `webui/next.config.ts` (S12).

## /gym — Mind Gym "Today"

- Today: one picked exercise with "Start" and "Show another", a week strip, optional goals, a link to the Daily brain session (`/think/session`) and four areas.
- Code: `app/(authenticated)/gym/page.tsx`, `features/gym/journey/` (`lib/pick.ts`, `components/TodayPick.tsx`, `GoalFinder.tsx`, `WeekStrip.tsx`), `features/gym/catalog.ts`.
- Loop: Practise.
- XP: none. Opening a page gives nothing.
- Skill: skill switch no. Practice/Test no.
- Merge: none. `../MERGE_MAP.md` part E proposes to retire it as a home, only if the owner agrees.
- Change:
  - [ ] Keep the page until Today's quests work. Do not build a second quest list here.
  - [ ] If the owner agrees to retire it: its exercise picker feeds the quests, `/gym` redirects, and `/gym/x/[id]` and `/gym/work` stay.
  - [ ] Then change the "back" and "Try today's exercise" links that point to `/gym` (`gym/progress/page.tsx`, `Portfolio.tsx`, `config/navigation-areas.ts`, `features/navigation/lib/area-links.ts`).
- Design: no new layout. Phone and desktop as now.
- Step: S06 (quest picker), S12 (retire). Moving the goal-based picker into the quests is in no step yet.
- Done when: no link is broken, and the person sees one list of "what to do now", not two.

## /gym/edge — The Edge

- Today: the person names a skill line, says whether they will clear the next bar, then types an answer against a server clock. An AI judges each rule. Ten levels. A drill checks the one rule that broke.
- Code: `app/(authenticated)/gym/edge/page.tsx`, `features/gym/edge/` (`actions.ts`, `lib/ladder.ts`, `lib/store.ts`, `components/Edge.tsx`).
- Loop: Prove (its bars become the trials).
- XP: none today. `actions.ts` never writes to the log. Lines are free text and not tied to a skill.
- Skill: skill switch not set by any step. It has its own clock, so no Practice/Test switch.
- Merge: G02, into the skill record, only if approved.
- Change:
  - [ ] Keep it working as practice (`actions.ts`).
  - [ ] Write a learning note after each judged bar. Give the task writer those notes; today it gets the line name and the last five tasks.
  - [ ] Let trials reuse the bars, clock and checks (`lib/ladder.ts`). The judge becomes the shared one from S04A.
  - [ ] Only if the owner decides it (open question 1): log each judged bar once, with judge `ai`, and show the Finish panel.
  - [ ] Link it from a menu or the skill record. No menu links to it today (`../README.md`).
- Design: Finish panel under the result. Phone: line switcher above the bar, as now. Desktop: lines in the side column, as now.
- Step: S07. Logging and XP: no step yet.
- Done when: practice works as before, a judged bar leaves one learning note, and a trial uses the same bar rules.

## /gym/progress — My progress

- Today: drill results of the last 4 weeks beside the 4 before, with latest sessions and "Delete progress history".
- Code: `app/(authenticated)/gym/progress/page.tsx`, `features/gym/progress/` (`lib/results.ts`, `lib/store.ts`, `actions.ts`).
- Loop: Review.
- XP: none. It only reads. Note: `lib/store.ts` `recordSession` also writes the log for many drills, so keep that function.
- Skill: no switch. Practice/Test no.
- Merge: G03, into `/growth`, only if approved.
- Change:
  - [ ] Only if G03 is approved: move the trends into Progress and redirect this address. Keep the delete button.
  - [ ] Otherwise: link it from Progress and keep the page.
- Design: Tabs page if merged. Phone: one column. Desktop: two columns of cards, as now.
- Step: S10.
- Done when: the same trends show from Progress or from this address, and stored results are unchanged.

## /gym/work — My work

- Today: all saved Mind Gym attempts with a filter, download and delete, plus "delete all".
- Code: `app/(authenticated)/gym/work/page.tsx`, `features/gym/journey/components/Portfolio.tsx`, `features/gym/journey/actions.ts`.
- Loop: Review.
- XP: none. Deleting an attempt also removes its log entry, so XP goes down. This is the person's own delete, so keep it.
- Skill: no switch. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Change the "Try today's exercise" link only if `/gym` is retired.
- Design: no change. Phone and desktop as now.
- Step: S12, only for the link.
- Done when: filter, download and delete work as before.

## /gym/x/[id] — One Mind Gym exercise

- Today: a task (starter or AI-written), the person's text or photo, "Save only" or "Get AI feedback", and past attempts. The ids cover create, studio, think and feel exercises.
- Code: `app/(authenticated)/gym/x/[id]/page.tsx`, `features/gym/components/ExerciseRunner.tsx`, `features/gym/actions.ts`, `features/gym/*/exercises.ts`.
- Loop: Practise.
- XP: proof `self`, key `gym:attempt:<id>`, dated by the first save. Area `craft` for create and studio, `mind` for think and feel.
- Skill: skill switch not set for this page. Practice/Test no: writing and photo work cannot be timed sensibly.
- Merge: none.
- Change:
  - [ ] Feel exercises: record with `scored: false` (`actions.ts`), following D6.
  - [ ] Other exercises: a finished practice gives `session` (20), not a tick.
  - [ ] Show the Finish panel after a save, with one next step. The 20 is given once per attempt; editing does not add more.
  - [ ] Accept `?topic=` as the start of the task or field (Handoff).
  - [ ] Send a Time beat for create, studio and think exercises. Send none for feel.
- Design: Finish panel under the feedback; no XP words on feel exercises, calm look. Phone: one column, history last. Desktop: history beside, as now.
- Step: no step yet. The runner (`gym/components`, `gym/actions.ts`) is in no card; W05 owns only `gym/create` and `gym/studio`.
- Done when: a think exercise saved twice gives one entry of 20, and a feel exercise shows in the log with 0 XP.

## /habits — Old habits address: no change (redirects to `/tasks/daily-schedule`)

## /habits/[id] — Old habit address: no change (redirects to `/tasks/daily-schedule/[id]`)

## /organise/practice-log — Practice Log & Timer

- Today: three tabs (Log, Timer, Insights) for the active skill, a week strip and an optional AI debrief.
- Code: `app/(authenticated)/organise/practice-log/page.tsx`, `features/practice/practice-log/` (`actions.ts`, `components/`, `lib/`).
- Loop: Practise.
- XP: proof `self`, source `practice`, area `craft`, with minutes, key `practice-log:<id>`. Sessions added by My Path are skipped here because they are already logged.
- Skill: no switch; each session already belongs to the active skill. Practice/Test no.
- Merge: G02, into the skill record, only if approved.
- Change:
  - [ ] A logged session gives `session` (flat 20), as "Who judges what" in `../GAME_RULES.md` says (`actions.ts`).
  - [ ] The agent tool `practice_log_session` uses the same key, so work counts once.
  - [ ] Show the Finish panel after a new save, not after an edit.
  - [ ] Its logged minutes count as time. The page sends no Time beat.
  - [ ] Link each skill record to this page. Only if G02 is approved: use these components as the record's Practice tab and redirect.
- Design: Finish panel above the form after saving. Tabs page as now. Phone: list reached by the "Saved sessions" button. Desktop: form and list side by side.
- Step: S01A (agent tool), S03 (time), S08 (record). The change from `self` to 20 XP and the Finish panel: no step yet.
- Done when: saving a session gives one entry of 20 for that skill, editing adds nothing, deleting removes it.

## /tasks — Tasks

- Today: one task list with views, projects and labels, bulk actions and today's promises.
- Code: `app/(authenticated)/tasks/page.tsx`, `features/tools/tasks/` (`actions.ts`, `components/TasksPage.tsx`, `TasksWorkspace.tsx`).
- Loop: Plan.
- XP: none today. `actions.ts` never writes to the log.
- Skill: no switch. GAME_RULES says a task counts for the skill it is linked to. Practice/Test no.
- Merge: G05, home, only if approved.
- Change:
  - [ ] Log done and undone tasks: key `task:<id>:<day>`, source `tasks`, area `discipline`, proof `self`, label `Task` (new `lib/task-log.ts`).
  - [ ] Call it after `saveTaskOps`, the note sync actions and the agent's `changeTasks`. Repeating tasks use `lastDoneAt`.
  - [ ] Import old finished tasks that have a date, safe to run twice.
  - [ ] Only if G05 is approved: add Reminders and Learning Tasks as tabs, each with its own store, and count open learning items on Today.
- Design: Tabs page if merged. Phone: the four view buttons stay. Desktop: sidebar as now.
- Step: S01, W07.
- Done when: ticking adds one entry, unticking removes it, deleting a finished task keeps it.

## /tasks/counters — Counter & Countdown

- Today: tap counters with targets and streaks, and countdown timers that ring while the app is open.
- Code: `app/(authenticated)/tasks/counters/page.tsx`, `features/tools/counters/` (`actions.ts`, `components/`).
- Loop: none.
- XP: none. Nothing is logged, and no step asks for it.
- Skill: no switch. Practice/Test no.
- Merge: G06 (counter half into Habits), only if approved. G06 says the countdown half moves to G07.
- Change:
  - [ ] Only if G06 is approved: show counters as a tab of `/tasks/daily-schedule`, same store, and redirect.
  - [ ] Only if G07 is also approved: move countdowns to the timer page. Until then they stay here.
- Design: Tabs page if merged. Phone: one card per row. Desktop: two.
- Step: W07.
- Done when: saved counters and running timers open unchanged, and alerts still ring.

## /tasks/daily-schedule — Daily Schedule

- Today: repeating tasks in time order with tabs Today, Dashboard and Manage. The last seven days can be filled in.
- Code: `app/(authenticated)/tasks/daily-schedule/page.tsx`, `features/tools/daily-schedule/` (`actions.ts`, `components/`).
- Loop: Plan. It feeds the Duty quest.
- XP: "Habit", proof `self`, area `discipline`, key `habit:<id>:<day>`. Unticking removes it; deleting a habit keeps past days.
- Skill: no switch. Practice/Test no.
- Merge: G06, home, only if approved.
- Change:
  - [ ] Move `logHabits` to new `lib/log.ts` and call it from the habits agent tool too.
  - [ ] Only if G06 is approved: add the counters tab.
- Design: Tabs page as now. Phone: one column, Quick add below. Desktop: Quick add beside the list.
- Step: S01, W07.
- Done when: a tick on screen and the same tick in chat give one entry.

## /tasks/daily-schedule/[id] — One habit

- Today: streaks, rates, a 60-day chart, a year heatmap and today's tick.
- Code: `app/(authenticated)/tasks/daily-schedule/[id]/page.tsx`, `features/tools/daily-schedule/components/HabitDetail.tsx`.
- Loop: Review.
- XP: the same entry as the list page; the tick uses the same save action.
- Skill: no switch. Practice/Test no.
- Merge: none (it stays a detail page of G06).
- Change: none beyond the log helper above.
- Design: no change. Phone: two stat columns. Desktop: five.
- Step: S01, through the shared action.
- Done when: a tick here gives the same single entry as on the list.

## /tasks/habits — Old habits address: no change (redirects to `/tasks/daily-schedule`)

## /tasks/habits/[id] — Old habit address: no change (redirects to `/tasks/daily-schedule/[id]`)

## /tasks/promise-land — Promise Land

- Today: goals and promises to yourself, a random draw, progress counts, goals offered from My Path, and "Make a task".
- Code: `app/(authenticated)/tasks/promise-land/page.tsx`, `features/promise-land/` (`actions.ts`, `components/`).
- Loop: Plan.
- XP: none. Nothing is logged. A task made from a goal earns its XP as a task.
- Skill: no switch. Practice/Test no.
- Merge: G04, home, only if approved.
- Change:
  - [ ] Only if G04 is approved: tabs My goal, Path, Promises to me, Promises to others. The goal form at `/start` opens from here. Same stores, old addresses redirect.
- Design: Tabs page if merged. Phone: form, draw, list. Desktop: draw in the right column, as now.
- Step: W07.
- Done when: every saved goal and promise still shows, and "Make a task" adds it to Today.

## /tasks/reminders — Reminders

- Today: repeating nudges in chosen hours and days, with Done or Skipped answers and today's counts.
- Code: `app/(authenticated)/tasks/reminders/page.tsx`, `features/tools/reminders/`.
- Loop: none.
- XP: none. Answers go to a reminder log, not the activity log. No step changes that.
- Skill: no switch. Practice/Test no.
- Merge: G05 (tab of Tasks), only if approved.
- Change:
  - [ ] Only if G05 is approved: move into a Tasks tab and redirect. Alerts must keep working on every page.
- Design: Tabs page if merged. Phone: one card per row. Desktop: two.
- Step: W07.
- Done when: saved reminders, answers and alerts work as before.

## /wellbeing/martial-arts — Boxing Coach

- Today: a safety note, a check-in with pain and red-flag stops, today's solo session, "I did it" with effort and feel, and a technique path with self-check passes.
- Code: `app/(authenticated)/wellbeing/martial-arts/page.tsx`, `features/practice/martial-arts/` (`actions.ts`, `components/`, `lib/`).
- Loop: Practise.
- XP: "Boxing session", proof `self`, area `body`, key `boxing:<planId>`, no minutes. For a boxing skill it also adds a practice log session with minutes, which writes no second XP entry.
- Skill: no skill switch (physical practice, limits apply). Practice/Test no.
- Merge: none.
- Change:
  - [ ] A finished session gives `session` (flat 20), as exercise does in `../GAME_RULES.md` (`actions.ts`).
  - [ ] Put the planned minutes on the log entry, so time is counted once. The page then sends no Time beat.
  - [ ] Write a learning note from the techniques drilled. Never include pain or the free note.
  - [ ] Show the Finish panel in `CompleteSession.tsx`. It replaces the "Session done" links with one next step.
  - [ ] A self-check pass gives no XP.
  - [ ] Keep the pain and red-flag stops as they are. No quest pushes training on a pain day.
- Design: Finish panel in place of the done card. Phone: next step, session, then path. Desktop: path beside the session.
- Step: W08.
- Done when: "I did it" pressed twice gives one entry of 20 with minutes, and sharp pain still blocks a session.

## Open questions

1. The Edge earns no XP. Should a judged bar be logged, how do levels 1 to 10 map to Easy to Expert, and which skill gets it? No step covers this.
2. `/gym/x/[id]` has no step. Which card owns `gym/components` and `gym/actions.ts`?
3. Practice Log: the rules say flat 20, the code gives a 5 XP tick, and no step changes it. Also its area is always `craft`, even for a physical skill. Which step, and which area?
4. Are all feel exercises unscored? D6 says feelings give no XP; they also include people skills such as saying no.
5. Tasks have a rule "count for the linked skill", but no step adds that link (not checked in the task types). Until then, do tasks follow the main area rule?
6. Should reminder answers, counter targets and kept promises ever give XP? Assumed no.
7. G06 moves countdowns to G07, but `/tasks/counters` is not in G07's app list. What if only G06 is approved?
8. `/gym/progress` is moved by G03 in `../MERGE_MAP.md` and S10, but `../MERGE_DECISIONS.md` does not name it under G03. Does a `yes` include it?
9. Should `/gym` be retired, and if so, who moves its goal-based picker into the quests?

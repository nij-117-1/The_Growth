# Steps

Order comes from dependencies. Paths are under `webui/src/` unless they start with `docs/` or `test_setup/`. Size is relative effort (S, M, L).

```
S01 -> S03
   \-> S02 -> S04 -> S05 -> wave 2 (W01 to W08, parallel) -> S12 -> S13 -> S14
                      \-> S06 -> S07 -> S08 -> S09 -> S10 -> S11 (before S12)
```

Waves 0 and 1 run one step at a time, because they touch shared files. Wave 2 runs in parallel.

**Merges need approval.** Wherever a step or card names a group (G01 to G32), merge it only if `MERGE_DECISIONS.md` says `yes`. If not, connect the apps and leave their pages separate.

## Wave 0: make the foundation true

### S01 Finished tasks and agent ticks reach the log
- Depends on: none. Size: S.
- Why first: the thinnest slice of the whole system. Tick a task, see XP on Today. It is also a bug fix.
- Owns: `features/tools/tasks/actions.ts`, new `features/tools/tasks/lib/task-log.ts`, `features/tools/daily-schedule/actions.ts`, new `features/tools/daily-schedule/lib/log.ts`, `features/agent-builder/prebuilt/agents/productivity/tasks.ts` and `habits.ts`.
- Build:
  - [ ] A pure function that compares two task documents and returns what became done or undone. Key `task:<id>:<day>`, source `tasks`, area `discipline`, proof `self`, label `Task`. Repeating tasks use `lastDoneAt`.
  - [ ] Call it after the save in `saveTaskOps`, in the note sync actions, and in the agent's `changeTasks`.
  - [ ] Move `logHabits` to `daily-schedule/lib/log.ts` and call it from the habits agent tool too.
  - [ ] An import of past completed tasks that have a date. Safe to run twice.
- Done when:
  - Ticking a task adds one entry, unticking removes it, ticking again gives one entry.
  - Deleting a finished task keeps its entry.
  - The same works through the Task Manager and Habit agents.
  - A failed log write does not fail the save.

### S01A Work done through agents reaches the log
- Depends on: S01. Size: M.
- Why: a point, card or session finished in a chat gives no XP today.
- Owns: `features/agent-builder/prebuilt/agents/learning/planner.ts`, `coach.ts`, `memory.ts`, `productivity/growth.ts`.
- Build:
  - [ ] Record after these tools: `study_roadmap_set_done`, `study_tasks_set_done`, `skills_tree_set_done`, `skills_milestone_set_status`, `memory_set_grade`, `memory_question_record`, `practice_log_session`.
  - [ ] Use the same log key as the matching screen action, so work counts once. Read the screen action first. If it records nothing, choose a key and note it for the screen card.
- Done when:
  - Doing the same thing on the screen and in chat gives one entry.
  - Unticking in chat removes the entry.

### S02 Rules version 2
- Depends on: S01. Size: M.
- Owns: `features/activity-log/lib/*`, `features/activity-log/types.ts`, its README, `.opencode/skills/activity-log-build/references/requirements.md`.
- Build:
  - [ ] Repeat cap, `scored: false`, `RULES_V2_FROM`. Time is not an input to `score`.
  - [ ] Area levels. `lib/ranks.ts` with the rank rules, pure.
  - [ ] Sources `quests` and `trials`. `normalizeLog` keeps the `scored` field.
  - [ ] Set `scored: false` where sleep, food, feelings, body check-ins and budget are recorded.
  - [ ] The Quest system is on when a person has never chosen (D5).
- Done when:
  - Tests cover each cap, the start date edge, and a log from before version 2 that keeps its exact total.
  - The existing six activity tests still pass, or each change to one is explained in the report.

### S03 Time invested
- Depends on: S01. Size: M. Tracking only: it must not touch XP, levels or quests.
- Owns: new `features/time/`, a new route under `app/api/`, one line in `app/(authenticated)/layout.tsx`, the settings page for the switch.
- Build:
  - [ ] Pure rules: how much one beat adds, which app an address belongs to, sums per day, skill and app.
  - [ ] Store `time-log`, a beat route that checks the session and the origin, a client component with the visible and idle checks.
  - [ ] The list of apps that log their own minutes. The off switch. Delete history.
- Done when:
  - Tests: a gap over the limit adds nothing, two tabs do not double, midnight uses the device day, a self-timed app adds nothing.
  - A signed-out request is refused. A request cannot name another user or a number of minutes.

### S04 The System kit
- Depends on: S02. Size: M.
- Owns: new `features/system/`, new `webui/scripts/run-tests.mjs`.
- Build:
  - [ ] `lib/loop.ts`: every training app, its loop stage, its log key prefixes, and its default next step.
  - [ ] `lib/handoffs.ts`: builds the next address with the topic. Start from `topic-suggestions/lib/handoffs.ts`.
  - [ ] `FinishPanel`: XP earned, area, quest progress, one main next step and one quiet one. It also works in Classic, without the game words.
  - [ ] A server helper that turns the entries just recorded into the panel's data, using the real rules.
  - [ ] A test runner script that handles `@/` and `server-only`. About 52 test files need this today (`docs/redesign/reports/163-final-pass.md`). No new dependency: `jiti` supports aliases.
- Done when:
  - Every training address in `MERGE_MAP.md` has an entry in `loop.ts`, checked by a test.
  - The panel shows 0 XP honestly when a cap was reached, with the reason.

### S05 Prove it: three apps in a row feel like one
- Depends on: S04. Size: M.
- Question: does topic, Finish panel and handoff really make it feel connected?
- How: connect Key Points, then MCQs, then Spaced Revision on one topic.
- Owns: `features/learning/key-points`, `features/practice/testing-portal`, `features/learning/memory-questions`, `features/learning/memory-revision`.
- Done when: you type a topic once in Key Points, test yourself on it, send the mistakes to Review, and all of it is in the log.
- Stop here and let the owner try it. If it does not feel right, change the kit before wave 2 copies it everywhere.

## Wave 1: the game

### S06 Quests
- Depends on: S05. Size: L.
- Owns: new `features/quests/`, `features/today/`.
- Build:
  - [ ] Pure picker: Duty from `buildToday`, Growth from `loop.ts`, Proof from measured apps.
  - [ ] Store `quests`: the day, the three quests, their match rules, whether one was swapped.
  - [ ] Completion from the log. The `quest:daily:<day>` entry.
  - [ ] Swap one. The light version on low-energy or pain days.
- Done when:
  - Reloading does not change today's quests. Doing the work in the app completes the quest without a click.
  - One failed data source gives fewer quests, not an error page.

### S07 Trials
- Depends on: S06. Size: M.
- Owns: `features/gym/edge/`, new `features/trials/`, `features/learning/milestones/`, `features/path/scores/`.
- Build:
  - [ ] An optional skill on an Edge line. Old lines keep working.
  - [ ] Trial rules for both kinds. The trial opens only at the right level.
  - [ ] The `trial:<skillId>:<rank>` entry, once.
- Done when:
  - A trial cannot be started by calling the action early.
  - When the AI call fails, the answer is kept and judging can be repeated.

### S08 Skill record
- Depends on: S07. Size: L. Covers G02.
- Owns: new `app/(authenticated)/skills/[id]/`, `features/skills-page/`, `features/practice/practice-log/components/`.
- Build:
  - [ ] Header: skill, rank, level, time invested, the next trial.
  - [ ] Tabs: Overview, Trials, Milestones, Scores, Practice, Skill tree.
  - [ ] `/skills` shows all skills as cards with rank and time. Its empty state is "Choose a skill".
- Done when: if G02 is approved, each of the four old pages is fully usable from here; if not, the record shows a summary and links to them. In both cases, and another user's skill id gives "not found".

### S09 Today
- Depends on: S08. Size: M. Covers G01.
- Owns: `features/dashboard/`, `app/(authenticated)/dashboard/`, `features/activity-log/components/StatusWindow.tsx`.
- Build:
  - [ ] First screen: status window (skill, rank, level, time today), three quests, one main button.
  - [ ] Main quest line from My Path. "Stressed now" one tap away.
  - [ ] Everything else moves lower or closes by default. No section is dropped without saying so.
- Done when: the owner confirms that at 1366 by 768 and on a phone, the status and the first quest show without scrolling.

### S10 Progress
- Depends on: S03, S09. Size: M. Covers G03.
- Owns: `features/growth/`, `app/(authenticated)/growth/`, `app/(authenticated)/personal/log/`, `app/(authenticated)/personal/review/`, `features/gym/progress/`.
- Build: tabs Overview, Time, Log, Weekly review. The Time tab shows today, week, per skill, per app, and total hours per skill.
- Done when: the hours on the Time tab equal logged plus active minutes for a test account with known data.

### S11 Expeditions
- Depends on: S06. Size: M.
- Owns: new `features/quests/expedition/`, `features/gym/daily-session/`.
- Build: pick a topic, run learn, practise, prove with a small bar showing the stage, and end with one summary. It can be left and resumed.
- Done when: one topic goes through three apps and is typed once.

### S11A Coach as the voice of the system
- Depends on: S07, S09. Size: M.
- Owns: `features/agent-builder/prebuilt/agents/skill-coach.ts`.
- Build: read-only tools for rank, today's quests, time and the next trial. The coach links to the right app. It never gives XP, passes a trial or ticks a quest itself.
- Done when: the coach names the same three quests Today shows.

## Wave 2: connect and merge (parallel)

Each agent takes one card. For every app in it: record finished work through a server action, show the Finish panel, add the next step, accept `?topic=`, and build the merged tabs for approved groups. Shared files go through the integrator.

Many of these apps already finish in a server action, so the hook goes there. Where the finish happens only in the browser (MCQs, Theoretical, Case File, Language test, Reader), add a small action that checks its input and uses a fixed label.

- **W01 Think A**: G08, G09, G27. Folders `practice/puzzle`, `practice/riddle`, `practice/guess-game`, `gym/codes`, `gym/stego`, `gym/maths`, `gym/coach`.
- **W02 Think B**: G10, G11, G12. Folders `practice/deduction`, `practice/cross-examine`, `practice/observation-trainer`, `practice/foresight-trainer`, `practice/bias-inoculator`, `gym/decisions`, `practice/simulator`, `practice/battleground`.
- **W03 Communicate**: G13, G14, Debate, Confidence. Folders `practice/debate`, `practice/negotiation`, `practice/executive-eq`, `practice/flattery-trainer`, `practice/extempore`, `practice/story-bank`, `practice/clarity-trainer`, `practice/joke-coach`, `practice/confidence-builder`, `path/situations`, `gym/feel/actions/talk.ts`, `people` (Hard conversation only).
- **W04 Language**: G15 to G18, and the language apps in K01. Folder `linguistic`.
- **W05 Create**: G19, G20, Story Sayer, Visual Feedback. Folders `gym/create`, `gym/studio`, `learning/story-sayer`, `practice/visual-feedback`.
- **W06 Learn**: G21, G22, G23, G25, Study Plan, Maps, 1%, Reader, Projects, Mastery. Folders `learning/tutor`, `learning/course-builder`, `learning/topic-suggestions`, `learning/subtopic-lister`, `learning/pareto-topics`, `learning/topic-of-the-day`, `learning/resource-suggestor`, `learning/trends`, `learning/arxiv`, `learning/roadmap`, `learning/knowledge-map`, `learning/skill-architect`, `learning/one-percent`, `learning/projects`, `reader`, `gym/memory`, `path/mastery`.
- **W07 Plan and work**: G04 to G07, G28. Folders `promise-land`, `people` (Promises only), `path/map`, `tools/tasks/components`, `tools/reminders`, `learning/learning-tasks`, `tools/daily-schedule/components`, `tools/counters`, `gym/focus`, `career`, `practice/interview`, `path/known`.
- **W08 Personal**: G29 to G32, Boxing. Folders `gym/feel` (not `talk.ts`), `learning/motivation`, `body`, `path/recovery`, `tools/food-diary`, `tools/nutrition`, `tools/ingredients`, `tools/recipe-finder`, `money`, `practice/martial-arts`. Only exercise and Boxing get the Finish panel.

`features/people` is shared by W03 and W07. Edit only the files of your own tool. If both need `people/actions.ts`, W03 goes first.

The apps of G24 and G26 are connected in S05. If those merges are approved, the integrator does them in S12.

Done when, for each card:
- Every training app in it writes a log entry when work is finished, once per real completion.
- No training app in it is a dead end.
- Every tab works from its direct address. Old saved data still opens.

If a card is too big for one run, finish and report whole groups. Do not leave a half-merged page.

## Wave 3: join it together

### S12 Integrator: one menu, old addresses
- Depends on: wave 2, S11. Size: L.
- Owns: `features/navigation/`, `config/navigation-areas.ts`, `next.config.ts`, the tool registries (`*-tools.ts`, `*-sections.ts`), `features/menu-hubs/`, all `layout.tsx` files.
- Build:
  - [ ] Redirects, `MOVED_ADDRESSES`, `FOLDED_APPS`, page descriptions, search entries.
  - [ ] The five areas in the top bar and the phone drawer. Retire the pages in part E of `MERGE_MAP.md` only if the owner agrees.
  - [ ] Pins, saved boards and agent links that point to old addresses still work.
- Done when: every address that moved reaches the right tab in one redirect, and `catalog-stale.test.ts` and `category-nav.test.ts` pass.

### S12A Agent merges (approved groups only)
- Depends on: S01A, S12. Size: L. Covers A01 to A08 in `MERGE_DECISIONS.md`.
- Owns: `features/agent-builder/prebuilt/`, `features/agent-builder/lib/replaced-agents.ts`.
- Build: follow `AGENT_DESIGN_STANDARD.md`. One group at a time. Add old ids to `REPLACED_AGENTS`.
- Done when: old chats still open, old memory is not lost, old agent links reach the new agent, every old tool is still there.

### S13 The System look
- Depends on: S12. Size: M.
- Owns: the `data-quest-ui` block in `globals.css`, `features/system/components/`.
- Build: status window, quest cards, rank badge, a short level-up message. Theme tokens only. Reduced motion shows no animation. Calm variant on Feel and Money.
- Done when: contrast meets WCAG 2.2 AA in light and dark, and Classic looks as it did.

### S14 Final check
- Depends on: S13. Size: M. Done by the main agent, not a subagent.
- Build: run `activity-log-check`, the type check and all unit tests. Write a short click-through list for the owner: set a goal, do three quests, pass a trial, see the time.
- Run the link scan again. Target: no training app is a dead end, and every training app reaches the log.
- Also run `security-code-review` on the time route and the finish actions, and `eu-compliance-review` on time tracking.
- Done when: each result is written down as passed, failed or not checked.

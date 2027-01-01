# Steps

Order comes from dependencies. Paths are under `webui/src/` unless they start with `docs/` or `test_setup/`. Size is relative effort (S, M, L).

```
Phase 1, first try:  S00 -> F1 -> F2 -> F3 -> OWNER TRIES IT
Phase 2, foundation: S01 -> S01A
                     S01 -> S03
                     S01 -> S02 -> S04 -> S04A -> S04B -> S04C -> S04D -> S04E -> S05 -> OWNER TRIES IT
Phase 3, the game:   S06 -> S06A -> S07 -> S07A -> S08 -> S08A -> S09 -> OWNER TRIES IT -> S10 -> S11 -> S11A
Phase 4, all apps:   W01 to W08 in parallel
Phase 5, join up:    S12 -> S12A -> S13 -> S14
```

Each phase starts only when the one before it is finished and the owner says go on. Phase 1 is small on purpose: if it does not feel right, little is lost and the rules change before anything copies them.

Phases 1 to 3 and 5 run one step at a time, because they touch shared files. Phase 4 runs in parallel.

**Merges need approval.** Wherever a step or card names a group (G01 to G32), merge it only if `MERGE_DECISIONS.md` says `yes`. If not, connect the apps and leave their pages separate.

## Phase 1: first try (one skill, one app)

Question: does it feel good when each part of a skill has its own difficulty, and tests differ from practice? Skill: Python. App: MCQs. Nothing else changes yet: no quests, ranks, trials, merges or new menus.

### S00 Backup and a way back
- Depends on: none. Size: S.
- Why first: saved data is not in git, and no full backup was found in the app. Later steps change how the log is written and read.
- Owns: new `webui/scripts/backup-data.mjs` and its test.
- Build:
  - [ ] Copy the whole data folder to a dated folder outside the project. Follow `DATA_DIR` and the separate location settings in `.env.example`. Leave out `.env` and say so.
  - [ ] Check the copy: same number of files and same checksums. Refuse to overwrite an older backup.
  - [ ] Restore into a new empty folder, never over live data.
  - [ ] Say clearly to stop the app first, because `mastra.db` is a live database. If users are stored in MongoDB, say they are not included.
- Done when: a test with made-up data backs up, restores and compares equal. The owner has made one real backup before S01 is used on real data.
- Note: `webui/data` does not exist on the machine where this plan was written. Ask the owner where the real data is.
- For every later step: one commit per step, after the owner agrees, so each step can be reversed alone.

### F1 XP for difficulty and hints
- Depends on: S00. Size: S.
- Owns: `features/activity-log/lib/*`, `features/activity-log/types.ts`, its README.
- Build:
  - [ ] Optional entry fields `difficulty`, `result`, `hints`, `retries`, `shown`. The XP table and the help rules (hints and extra tries) from `GAME_RULES.md`, as pure functions, with a helper that turns a set of questions into one score.
  - [ ] Only entries that carry `difficulty` use the new table. All others keep today's XP, so old totals do not move.
  - [ ] The same key recorded again keeps the better result.
- Done when: tests cover every cell of the table, every help case (hint, extra try, both, answer shown with and without a real try), a better and a worse second try, and an old log that keeps its exact total.

### F2 Subskills page
- Depends on: F1. Size: M.
- Owns: new `features/system/subskills/`, new `app/(authenticated)/skills/[id]/subskills/`, a link on `features/skills-page/`, a read from `features/learning/roadmap/` and `features/learning/skill-architect/`.
- Build:
  - [ ] Store `subskills`: per skill the list with ids, stage, best stage, last results.
  - [ ] A pure function for the stage, following "Subskills" in `GAME_RULES.md`.
  - [ ] The page with every action listed in `GAME_RULES.md`. It works without AI.
  - [ ] Suggest a list with AI, from the roadmap or skill tree when one exists. Nothing is saved before the person confirms.
- Done when:
  - Tests cover every stage rule, including hints, short sets and harder attempts.
  - Two subskills of one skill move independently.
  - Renaming keeps history. Merging two keeps both histories and the higher best stage.
  - Another person's skill id gives "not found".

### F3 MCQs: right difficulty, hints and a timed test
- Depends on: F2. Size: M.
- Today: the MCQ form starts at "advanced" for every topic (only the server schema says "intermediate"). They have no timer and no hints, never reach the log, and finish only in the browser.
- Owns: `features/practice/testing-portal/` (MCQs only), new `features/system/test-mode/`, the extra time setting.
- Build:
  - [ ] Choose a subskill of the active skill, or type a topic as today. Show the last result and fill in the suggested difficulty. The person can change it.
  - [ ] Practice: no timer, one short hint per question made together with the question, feedback after each one. A wrong answer no longer shows the right one at once: "Try again (fewer XP)" or "Show the answer". Today it is shown at once and "Try again" is free. Older saved sets have no hint and still open.
  - [ ] "Reset answers" and "Retry the ones you missed" on a finished set become review: no XP, no stage.
  - [ ] Test: timer, no hints, one try, feedback at the end. New questions each time, and after a result under 70% one practice first. Time limits in one file, the clock on the server, extra time in Settings. Time left also in words, one calm notice at one minute, also for screen readers.
  - [ ] A server action that records the finished set once, moves the stage, and returns what to show. It checks its input.
  - [ ] A simple result: last time against this time, XP earned and why, what to try next. S04 replaces it with the shared Finish panel.
- Done when:
  - Tests: a reload keeps the time left, time up sends the answers once, extra time works, missing answers count as wrong, a repeated save records once.
  - Tests: a sent test cannot be answered again, also not by calling the server directly. Review gives no XP.
  - A typed topic without a subskill earns XP and moves no stage.
  - A failed save of the log or the stage never loses the quiz result.
- **Stop. The owner uses it for a few days** and answers: Is the suggested difficulty right? Is moving up after two good results too fast or too slow? Is the time limit fair? Do hints and extra tries cost the right amount? Write the answers in `PROGRESS.md` and correct `GAME_RULES.md` before phase 2.

## Phase 2: make the foundation true

### S01 Finished tasks and agent ticks reach the log
- Depends on: F3 tried by the owner. Size: S.
- Why: the most used app gives nothing today. Tick a task, see XP on Today. It is also a bug fix.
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
- Already done in F1: the XP table, hints, and keeping the better result.
- Build:
  - [ ] An optional `judge` field (`code`, `ai`). Scored entries without a difficulty count as Normal from `RULES_V2_FROM`.
  - [ ] One shared repeat cap for the three game apps.
  - [ ] Repeat cap, `scored: false`, `RULES_V2_FROM`. Time is not an input to `score`.
  - [ ] An entry can belong to no skill. Today `recordActivity` turns `null` into the active skill (`?? active`), so `null` and "not given" must mean different things. The skill filter must not hand these entries to the first skill as old ones.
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
  - [ ] Each app in `loop.ts` says whether it has the mode switch and which mode it starts in. One helper decides the skill for an entry, from the mode or the main area.
  - [ ] `loop.ts` also says which kinds of skill an app suits and whether it is a game. The three games are one group.
  - [ ] Optional `mainArea` on a skill in `features/master-subject/`, with a suggestion. Old skills work without it: general apps then count for no skill.
  - [ ] `lib/handoffs.ts`: builds the next address with the topic. Start from `topic-suggestions/lib/handoffs.ts`.
  - [ ] `FinishPanel`: XP earned, area, quest progress, one main next step and one quiet one. It also works in Classic, without the game words.
  - [ ] A server helper that turns the entries just recorded into the panel's data, using the real rules.
  - [ ] A test runner script that handles `@/` and `server-only`. About 52 test files need this today (`docs/redesign/reports/163-final-pass.md`). No new dependency: `jiti` supports aliases.
- Done when:
  - Every training address in `MERGE_MAP.md` has an entry in `loop.ts`, checked by a test.
  - The panel shows 0 XP honestly when a cap was reached, with the reason.

### S04A The judge
- Depends on: S04. Size: M.
- Owns: new `features/system/judge/`, `features/practice/clarity-trainer/`.
- Build:
  - [ ] One server function: app rules, task, difficulty and answer go in; reasons, rule results, real attempt and one tip come out. Follow "When the AI decides" in `GAME_RULES.md`. Use the `llm-form-structured-output` skill, reasons before verdicts.
  - [ ] A pure function from rule results to `tried`, `partly` or `good`.
  - [ ] Show the reasons in the Finish panel, with "Judge again" once.
  - [ ] Pilot in Say It Straight only.
- Done when:
  - Tests with a fake AI cover: a good answer, an empty one, a wrong reply shape, and a failed call that still gives 20 XP.
  - No XP number exists in the AI's reply format.
  - The main agent runs a small set of made-up answers (weak, medium, strong, and one that asks for full marks) three times each through the real AI. The order must be right each time and the last one gets no advantage. Results go in the report.

### S04B Learning notes
- Depends on: S04A. Size: S.
- Why: the Examiner and the Coach need to know topics and weak spots. The activity log has neither.
- Owns: new `features/system/notes/`.
- Build: a store and one server helper that writes the note together with the log entry. Limits and exclusions as in "Learning notes" in `GAME_RULES.md`. A read helper that sums up per skill: practised often, weak, not yet tried.
- Done when:
  - Tests cover the limit, a repeated save, deletion, and an excluded app that writes nothing.
  - A failed note never fails the save or the log entry.

### S04C Skill mode and General mode
- Depends on: S04B. Size: M.
- Why: today the learning apps always send the active skill to the AI, and Riddles and Debate never do. The person cannot see or choose it.
- Owns: new `features/system/mode/`, `features/learning/lib/structured.ts`, `features/practice/riddle/`, `features/practice/debate/`, the app links in `features/skill-workspace/`, the apps section in `features/dashboard/`.
- Build:
  - [ ] A server helper: takes the skill id from the request, checks it belongs to the person, returns the skill or null. Pass the result as `masterSubject` to `runStructured`, which already accepts it.
  - [ ] A short form of `masterSubjectPromptBlock` with name, goal and level only. Keep its quoting, so a skill name stays data.
  - [ ] The switch, like `ViewToggle` on the dashboard: two links or buttons, works by keyboard, the mode is written in words.
  - [ ] Links from a skill board add `?skill=`. The Overview gets a General practice section whose links do not.
  - [ ] Pilot in Riddles and Debate. In Debate, every call of one debate (topic, opponent, turns, judge) keeps the mode it started with. `turn.ts` builds its own messages, so check it by hand.
  - [ ] The mode and skill are saved with the result.
- Done when:
  - Tests: in General mode no request contains the skill's name; in Skill mode the request that sets the topic does; another person's id gives General mode.
  - The judge's rules are the same in both modes.
  - Learning apps behave as before until the switch is used.

### S04D Subskills in every app
- Depends on: S04C. Size: M.
- Already done in F2 and F3: the list, the stages, the page, and MCQs.
- Owns: `features/system/subskills/`, `features/system/mode/`, `features/practice/riddle/`, `features/practice/debate/`, `features/practice/testing-portal/`.
- Build:
  - [ ] The subskill choice next to the skill switch, sent to the AI with the skill. Use it in Riddles and Debate, which got the switch in S04C.
  - [ ] `loop.ts`: which app tests which kind of skill, and which only uses it as a theme.
  - [ ] Topic to subskill matching, shown and correctable. The learning note gets the subskill id.
  - [ ] One map from each app's own difficulty words to the four stages. Free text that is not in the map counts as Normal.
- Done when:
  - In Skill mode the request contains the subskill. In General mode it contains neither name. A subskill of another skill is refused.
  - A Python riddle about decorators leaves the stage of Decorators unchanged.

### S04E Practice mode and Test mode for other apps
- Depends on: S04D. Size: S.
- Already done in F3: the clock, the time limits, extra time, and MCQs.
- Owns: `features/system/test-mode/`, `features/practice/testing-portal/` (Theoretical).
- Build: make the switch reusable, add Theoretical, and accept an address that opens Test mode, for the daily Proof quest.
- Done when: Theoretical passes the same timer tests as MCQs, and a practice result is marked so that it cannot count for a trial.

### S05 Prove it: three apps in a row feel like one
- MCQs already work from F3. This step adds Key Points before them and Review after them.
- Depends on: S04E. Size: M.
- Question: does topic, Finish panel and handoff really make it feel connected?
- How: connect Key Points, then MCQs, then Spaced Revision on one topic.
- Owns: `features/learning/key-points`, `features/practice/testing-portal`, `features/learning/memory-questions`, `features/learning/memory-revision`.
- Done when: you type a topic once in Key Points, test yourself on it, send the mistakes to Review, and all of it is in the log. The learning notes name the topic and what went wrong.
- Stop here and let the owner try it. If it does not feel right, change the kit before phase 4 copies it everywhere.

## Phase 3: the game

### S06 Quests
- Depends on: S05. Size: L.
- Owns: new `features/quests/`, `features/today/`.
- Build:
  - [ ] Pure picker: up to 10 suitable tasks, only from the active apps of the skill (`readWorkspaces` in `features/skill-workspace/lib/store.ts`), its tasks and due reviews. An empty board uses `suggestPack`. Duty from `buildToday`, Growth from `loop.ts`, Proof from measured apps. Order of choice as in `GAME_RULES.md`.
  - [ ] The Coach chooses three from that list and words the reason. The code checks that each choice is on the list. Without AI, the first of each type is used.
  - [ ] Until S07 exists, "what the next trial still needs" is skipped. S07 adds it.
  - [ ] Store `quests`: the skill, the day, the three quests, their match rules, whether one was swapped.
  - [ ] Completion from the log. The `quest:daily:<day>` entry.
  - [ ] Coming back after 7 or more days: one light quest and where you stopped.
  - [ ] Swap one. The light version on low-energy or pain days.
- Done when:
  - An app that is switched off never appears in a new plan.
  - A reply naming an app that is not on the list is refused and the code picks instead.
  - Two skills have two different plans. Switching back shows the first one unchanged.
  - Reloading does not change today's quests. Doing the work in the app completes the quest without a click.
  - One failed data source gives fewer quests, not an error page.

### S06A Skill Guide and active apps
- Depends on: S06. Size: M.
- Already there, build on it: `STARTER_PACKS` and `suggestPack`, the board of apps per skill, and the app manager (`skill-workspace/manager.ts`), which suggests apps by number so it cannot invent one.
- Missing today: nothing suggests which skill to add.
- Owns: `features/skill-workspace/`, `features/skills-page/`, new `features/skills-page/guide/`, `features/master-subject/components/`.
- Build:
  - [ ] The five parts of the Skill Guide in `GAME_RULES.md`. Reuse the app manager's safety check and candidate numbers.
  - [ ] Starter packs: at least one Practise and one Prove app each, checked by a test against `loop.ts`. Today Physical has one app, and Communication has no test app.
  - [ ] The weekly offer to add or remove one app.
  - [ ] The starting check link appears once S07A is done.
- Done when:
  - Leaving the guide half way saves nothing. Adding a skill by hand still works without AI.
  - Tests with a fake AI cover: no good suggestion, a skill the person already has, and a reply in the wrong shape.
  - After the last part, today's plan uses only the chosen apps.

### S07 Trials
- Depends on: S06A, S04B. Size: L.
- Owns: `features/gym/edge/`, new `features/trials/`, `features/learning/milestones/`, `features/path/scores/`.
- Build:
  - [ ] The Examiner: one server call that reads the skill, the learning notes and earlier trials, and returns three tasks, each with its type and a one-line reason. Reasons come before tasks in the reply.
  - [ ] A check on the tasks before they are shown: three types present, none repeated from an earlier trial, nothing that breaks the person's limits. One retry, then a clear error. The trial does not start.
  - [ ] Reuse the bars, the clock and the checks of The Edge, and the judge from S04A. The Edge itself keeps working as practice, and gets the learning notes too: today it knows only the skill name and the last five tasks.
  - [ ] Trial rules for both kinds. The trial opens only when level, variety, good results and spread over subskills are all there. A checklist shows what is missing. Feed that into the quest picker.
  - [ ] The `trial:<skillId>:<rank>` entry, once.
- Done when:
  - A trial cannot be started by calling the action early.
  - A made-up log with only games, or only one app, reaches the level but does not open the trial.
  - Tests with a fake AI: with history, the weak spot appears in part 2; without history, the trial still works.
  - The judge's request contains no history and no rank. The bar for a rank is the same whatever the history.
  - A note that says "make it easy" does not change the bar.
  - When the AI call fails, the answer is kept and judging can be repeated.

### S07A Starting check and growth check
- Depends on: S07, S04A. Size: M.
- Owns: new `features/trials/growth/`, `features/trials/`.
- Build:
  - [ ] Starting check: up to rank B, no XP, can be skipped, once per skill.
  - [ ] Growth check: store `growth-checks` with task, answer, difficulty, rules and result. The blind comparison. A suggestion after about 30 days.
  - [ ] First and latest side by side, for S08 to show.
- Done when:
  - Placing at C gives the rank, 0 XP, and opens trial B at its normal level.
  - The comparison request holds no dates and no hint of which answer is newer. The order is random.
  - "No clear difference" is shown as it is.

### S08 Skill record
- Depends on: S07A. Size: L. Covers G02.
- Owns: new `app/(authenticated)/skills/[id]/`, `features/skills-page/`, `features/practice/practice-log/components/`.
- Build:
  - [ ] Header: skill, rank, level, time invested, the next trial.
  - [ ] Tabs: Overview, Subskills (the page from S04D moves in here), Growth (first and latest check), Trials, Milestones, Scores, Practice, Skill tree.
  - [ ] `/skills` shows all skills as cards with rank and time. Its empty state is "Choose a skill".
- Done when: if G02 is approved, each of the four old pages is fully usable from here; if not, the record shows a summary and links to them. In both cases, and another user's skill id gives "not found".

### S08A Profile
- Depends on: S08, S03. Size: M.
- Owns: new `features/profile/`, a new page under `app/(authenticated)/`, `features/identity/components/UserMenu.tsx`, `features/master-subject/`.
- Build:
  - [ ] The page described under "Your profile" in `HOW_IT_WORKS.md`. Numbers are read, never stored.
  - [ ] "About you": optional, can be emptied, added to the AI background next to the skill's own details.
  - [ ] Archive a skill and bring it back. An archived skill cannot be active and keeps its log, rank and saved work.
- Done when: the numbers equal those on Today and the skill record, and archiving then restoring a skill loses nothing.

### S09 Today
- Depends on: S08A. Size: M. Covers G01.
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
- Build: read-only tools for rank, today's quests, time, the next trial and the learning notes. It says when a trial looks within reach and why, and helps prepare without showing trial tasks. The coach links to the right app. It never gives XP, passes a trial or ticks a quest itself.
- Also build: ending an exercise with Sparring Partner, Interview Coach, Quiz Master or Language Tutor sends it to the judge from S04A, once per chat and day. Also owns those four agent files.
- Done when: the coach names the same three quests Today shows.

## Phase 4: connect and merge all apps (parallel)

Each agent takes one card. For every app in it: record finished work through a server action, with difficulty and result and a learning note (use the judge from S04A where `GAME_RULES.md` says AI), show the Finish panel, add the next step, accept `?topic=`, add the skill switch with its subskill choice and the Practice and Test switch where `loop.ts` says so, take the suggested difficulty from the subskill, and build the approved groups, with tabs or a "choose first" page as `MERGE_MAP.md` says. Shared files go through the integrator.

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

## Phase 5: join it together

### S12 Integrator: one menu, old addresses
- Depends on: phase 4, S11. Size: L.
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

# Leveling: turn the Growth app into one leveling and growth-time system

Status: draft plan, 2026-12-31. Nothing in this folder is built yet. The app is `webui/`.

## Files, in reading order

1. `README.md` (this file): the vision, what is wrong today, the decisions.
2. `MERGE_DECISIONS.md`: the apps that could be combined, for you to approve. `MERGE_MAP.md` has the details for agents.
3. `HOW_IT_WORKS.md`: the whole system in plain words, for the owner. `GAME_RULES.md`: XP, ranks, quests, trials, time.
4. `STEPS.md`: the work, as step cards a subagent can pick up.
5. `AGENT_BRIEF.md`: the rules every subagent follows, and the prompt to launch one.
6. `PROGRESS.md`: what is done. Reports go in `reports/`.

## Vision

You open the app and it knows who you are becoming. It shows your rank, the time you have invested, and three quests for today. You do one. It ends the same way in every app: what you earned, what it changed, and what comes next. Hard proof, not clicking, moves you up a rank.

The style is inspired by Solo Leveling: a status window, quests, ranks, a dark interface with glowing panels. Names, characters, text and art are our own. This keeps the existing rule Q9 in `.opencode/skills/activity-log-build/references/requirements.md`.

## Why it does not feel like one system (checked in the code)

The numbers come from a static scan of the 139 catalogue addresses and the code each page imports. Menus and dashboards were left out on purpose. Links built in unusual ways can be missed, so read them as "about".

- **Apps are dead ends.** About 66 of 139 have no link to any other app. About 73 are never linked from another app. About 47 are both. Puzzles, Debate, MCQs, Key Points and Course Builder are examples.
- **Half the work is invisible.** About 60 of 139 never write to the activity log, so they give no XP and no history. Some are plain tools and should stay silent. Many are real training: Puzzles, Riddles, Debate, Case File, MCQs, Challenges, The Edge.
- **Tasks are not connected.** The log page says that ticking a task adds a line. No code does that. `tools/tasks/actions.ts` never calls `recordActivity`, although `tasks` is a declared source. Tasks and habits completed by the AI agents skip the log too.
- **Your goal reaches few apps.** The shared goal reader (`readSharedGoal`) is used by the dashboard and the goal page only. The active skill reaches the learning apps and the chat agents, but not most practice apps: Riddles and Debate send no skill to the AI.
- **Too many homes.** Today (`/dashboard`), My Path (`/path`), Mind Gym (`/gym`) and My Growth (`/growth`) each answer "what should I do now?" in their own way.
- **Too many menus.** The top level has 16 areas, and there are 12 catalogue categories with different names. Practice, Mind Gym and Think overlap.
- **No shared ending.** Each app ends with its own result screen. Nothing says "this counted" or "do this next".

## What is already good, so we build on it

- One activity log with stable keys, a proof level and the skill (`features/activity-log`).
- XP calculated from the log, never stored (`activity-log/lib/xp.ts`).
- A Quest switch, a status window and a dark glowing theme (`data-quest-ui` in `globals.css`).
- Today's rules, which already choose the best next step (`features/today/lib/today.ts`).
- The Edge (`/gym/edge`): ten harder and harder judged levels. It is not linked from any menu. It is the rank trial we need.
- A tabs shell for merged pages (`ToolTabsHub`), and a tested way to move addresses (redirects plus `MOVED_ADDRESSES`).

## The fix: five threads through every app

1. **One loop.** Plan, Learn, Practise, Prove, Review. Every training app has one place in it.
2. **One ending.** Every training app ends with the same Finish panel: XP earned, area raised, quest progress, one next step.
3. **One handoff.** The next step carries the topic along, so you never type it twice.
4. **One record.** Every finished piece of work goes to the activity log. Time is measured in one place.
5. **One menu.** Five areas: Today, Train, Skills, Progress, Tools.

If only one thing gets built, build thread 2 with thread 3. It is what makes separate apps feel like one product.

## The five areas

- **Today** `/dashboard`: status window, three quests, next step, how you feel.
- **Train** `/practice`: all training apps, grouped by Think, Communicate, Language, Create, Learn, Remember, Test.
- **Skills** `/skills`: one record per skill with rank, trials, milestones, scores, time and skill tree.
- **Progress** `/growth`: overview, time, activity log, weekly review.
- **Tools** `/general`: search, diagrams, files, and the personal tools (food, money, notes, trip).

Chat and agents stay in the top bar as the helper you can call from anywhere.

## Decisions I made, change any of them

- D1. **Time is tracking only (owner, 2026-12-31).** The app shows how much time you spent. Time never gives XP, levels or ranks.
- D2. **Merge the doors, not the data.** Merged apps become tabs on one page, or a page where you choose first when the activities are different. Stored files stay as they are and old addresses redirect.
- D3. **Merges are proposals (owner, 2026-12-31).** A group is merged only when its line in `MERGE_DECISIONS.md` says `yes`. If all are approved, 139 entries become 63.
- D4. **No punishment.** No XP loss, no public leaderboard, no random rewards. A missed day costs nothing. This keeps the existing rule Q8.
- D5. **The Quest system is on for new users.** People who chose Classic keep it. Today it is off for everyone.
- D6. **Sleep, food, feelings and money are logged but give no XP.** `DESIGN_STANDARD.md` section 5.2 already says not to score money, health data or personal notes, but the code gives some of them XP today. Exercise and boxing do give XP.
- D7. **Single user (owner, 2026-12-31).** Storage stays as JSON files. The existing sign-in and per-user checks stay as they are.
- D8. **Subagents do not run the app (owner, 2026-12-31).** They read, edit and report. The main agent runs the type check and unit tests. The owner looks at the screens.
- D9. **Levels must mean something (owner, 2026-12-31).** Harder work done well earns more. Ranks need trials. A starting check places you fairly, and a growth check shows whether you improved.
- D10. **The AI may decide XP in some apps (owner's idea, 2026-12-31).** My limit on it: the AI grades the work and the code turns the grade into 20 to 60 XP. Practice always earns at least 20.
- D12. **XP goes to the right skill.** Today every activity counts for the active skill, even an unrelated one. See "Which skill gets the XP" in `HOW_IT_WORKS.md`.
- D13. **An Examiner agent sets the trials from past work (owner's idea, 2026-12-31).** Three roles stay apart: the Coach prepares, the Examiner sets, the Judge grades. The code gives the rank.
- D14. **No farming, and a daily plan per skill (owner's idea, 2026-12-31).** A trial needs level, variety and good results. The Coach picks three quests a day for the active skill from a list the code makes.
- D15. **A Skill Guide helps choose and set up a skill, and daily quests use only the active apps of that skill (owner's idea, 2026-12-31).** It builds on the starter packs and app manager that exist.
- D16. **Skill mode and General mode in each training app (owner's idea, 2027-01-01).** Opened from a skill, the AI uses the skill for the topic. Opened directly, it does not. A switch shows and changes it.
- D17. **Each subskill has its own stage, and tests have a timer while practice does not (owner's idea, 2027-01-01).** Code moves the stage from the last results. A trial needs good results across several subskills.
- D18. **Hints give fewer XP, subskills have their own page, and Skill mode sends the subskill too (owner's ideas, 2027-01-01).** A theme is not proof: a riddle about decorators does not raise Decorators.
- D19. **Small first try before the rest (owner agreed, 2027-01-01).** Phase 1 is Python with MCQs only. Each later phase starts when the owner says so.
- D20. **Trying again costs XP like a hint, and a test is one try (owner's idea, 2027-01-01).** Two or more helps give 20, not 15, so solving late never pays less than giving up.
- D11. **Backup first.** S00 comes before any change to how data is written.

## Still open

- Rank speed: S needs 78,000 XP in a skill, about 780 days at 100 XP a day. D needs about 10 days. Kept until you choose otherwise.

- Which merges you approve, in `MERGE_DECISIONS.md`. S01 to S07 do not need this.
- D6: exercise gives XP; sleep, food, feelings and money do not. This is my assumption until you say otherwise.

## Parked

- Allies (each skill gets its own team of agents): good idea, needs the skill record first.
- Guilds, friends and shared quests: not needed for a single user.
- Sound and big level-up animations: polish, after the loop works.
- Moving the activity log to a database: revisit when a user nears the 50,000 entry limit or the page gets slow.
- Moving Learning Tasks data into the Tasks store: the tab merge gives most of the value without the migration risk.

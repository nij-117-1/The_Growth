# Game rules

One place for every rule. Code lives in `activity-log/lib/xp.ts`, `features/quests` and `features/time`. Change this file and the code together.

## Principles

1. Rewards follow work that is finished. Opening a page gives nothing.
2. Every number can be explained by pointing at log entries.
3. Nothing is taken away. Progress a person already has never drops because we changed a rule.
4. The client never sends XP, and never sends log entries directly.
5. Rest is allowed. No guilt text, no countdown to a loss.

## XP

**Practice always earns XP. Doing harder work well earns more. Practice alone never raises a rank: that takes a trial.**

- Tick (`self`): 5, at most 30 a day.
- Finished practice without a score (`session`): 20.
- Finished practice with a score (`measured`): 20 for the work, plus a bonus of 0 to 40.
- Opening an app, reading, or only chatting: 0.

The bonus depends on difficulty and result:

| Difficulty | Tried (under 40%) | Partly (40 to 69%) | Good (70% or more) |
|---|---|---|---|
| 1 Easy | 0 | 3 | 5 |
| 2 Normal | 0 | 5 | 10 |
| 3 Hard | 0 | 13 | 25 |
| 4 Expert | 0 | 20 | 40 |

So a good result gives 25, 30, 45 or 60 XP. Failing at something hard still gives 20. An app without a difficulty counts as Normal, so a good result stays at today's 30.

Other rules, new in version 2:

- **Help lowers the bonus, never the 20 for the work** (owner's ideas, 2027-01-01). Help means a hint or another try at the same task. Both count the same and are added together. Only Practice mode has them.
  - One task, such as a riddle: no help, full bonus. One help, half the bonus. Two or more, no bonus, so 20.
  - Answer shown after a real try: 20. Answer shown without a real try: 10.
  - A set of questions: solved with no help counts 1, with one help counts half, with more help or after the answer was shown counts 0. The table then uses that score.
  - Trying again never costs XP already earned: the best of the tries counts, each with its own help count.
  - The cost is written on the button before it is pressed: "Hint (fewer XP)", "Try again (fewer XP)".
  - After a wrong answer the right one stays hidden. The person chooses "Try again" or "Show the answer".
  - Help outside the task, such as an explanation after answering, is free.
- **Difficulty is fixed before the work starts.** It comes from the setting the person picked, or from the AI when it makes the task. It cannot change after the answer.
- **Same task again after it is finished:** welcome as review, but it gives no new XP and moves no stage, because the answers are known. New questions on the same subskill are a new task with full XP.
- **Repeat cap.** The same app and label gives full XP for its first 3 entries a day, then 0. Reason: Memory Quiz writes one `measured` entry per answer, so 20 answers give 600 XP today.
- **Games share one cap.** Riddles, Puzzles and Guess Game together give full XP for 3 entries a day, then 0.
- **Unscored entries.** An entry can carry `scored: false`. It shows in the log and gives 0 XP. Used for sleep, food, feelings, body check-ins and money.
- **Time gives no XP.** It is tracked and shown, never scored.
- **Start date.** Version 2 applies to days from `RULES_V2_FROM`. Older days keep the old rules, so nobody loses a level.

The level curve stays: level `n` starts at `50 * n * (n - 1)` XP.

## Subskills

A skill has parts. In Python: functions, classes, decorators, testing. Someone can be strong in one and new in another, so each part keeps its own **stage**.

**The list.** 6 to 20 subskills per skill. The AI suggests them, starting from the roadmap or skill tree when there is one. The person adds, renames, merges or removes. Each has a fixed id, so renaming loses nothing.

**The stage** is the difficulty to try next: Easy, Normal, Hard or Expert. It is not an XP level. XP stays on the skill.

How the stage moves, decided by code:

- **Start:** the starting check, else Easy for a beginner and Normal for everyone else.
- **Up one:** two good results in a row at this stage, at least one of them in Test mode.
- **Stay:** a partly good result.
- **Down one:** two results under 40% in a row. The best stage ever reached stays visible.
- **Not tried for 30 days:** the stage stays, and the app suggests a quick check first.
- A set of fewer than 3 questions does not move the stage. A result with hints or extra tries never moves it up.
- An attempt at a harder stage counts for that stage. Two good ones there move the person up to it.
- The app fills in the suggested difficulty. The person can always choose another.

**What the person sees before starting:** "Decorators. Last time: Normal, 8 of 10, 12 December. Today: Hard." After finishing: last time against this time, and what comes next.

**The Subskills page** (`/skills/<id>/subskills`, later a tab of the skill record). For each subskill: stage, best stage, last result, last day, weak point, and "Practise" and "Test" buttons. The person can:

- add, rename, reorder, merge, archive and bring back;
- ask the AI for missing ones, and pick from its list;
- set the stage by hand when it is clearly wrong. This is marked "set by you" and gives no XP and no trial credit;
- mark up to three as focus, so the daily plan prefers them.

Deleting is only possible for a subskill without results. Otherwise it is archived.

**Subskills in other apps.** In Skill mode every app with the switch also has a small choice next to it: **For Python: Decorators**. The options are one subskill, "Whole skill", or "Choose for me" (focus first, then the lowest stage). "Choose for me" is the start value.

- The AI gets the skill and the subskill. A riddle or debate is then about decorators, not about Python in general.
- The address carries `?skill=<id>&sub=<id>`. The server checks that the subskill belongs to that skill.
- **Theme or proof.** Only an app that really tests the subskill moves its stage. MCQs about decorators do. A riddle or debate about decorators uses it as a theme: it is saved in the learning note as practice and moves no stage. For Public speaking it is the other way round: a debate does test "answering objections". `loop.ts` says which app tests which kind of skill.
- General mode sends neither.

**Matching a topic to a subskill:** the app offers the list first. Free text is matched to the closest subskill and shown, so the person can correct it. No match means "Other", which moves no stage. The app offers to add it after the third time.

## Practice mode and Test mode

| | Practice | Test |
|---|---|---|
| Timer | none | yes |
| Hints | allowed, fewer XP | none |
| Try again | allowed, fewer XP | none, one try |
| Feedback | after each question | at the end |
| XP | yes | yes, same table |
| Moves the stage up | partly (one of the two results) | yes |
| Counts as a good result for a trial | no | yes |

- Hints and extra tries lower XP as described under XP. A result with either never counts for a trial.
- **A test is one try.** Answers can be changed until the test is sent or time is up, then they are final. Leaving the page does not stop the clock or give a new try.
- After a test, the missed questions can be practised as review, without XP.
- A new test always has new questions. After a test under 70%, the next test on that subskill opens after one finished practice on it.
- If the app or the AI fails, the try is not used up.
- The server keeps the clock, as The Edge does. Reloading does not stop it.
- When time is up, the answers so far are sent. Missing answers count as wrong.
- First values for MCQs, per question: Easy 45 seconds, Normal 60, Hard 90, Expert 120. Theoretical, per question: 5, 8, 12 and 15 minutes.
- Settings has extra time (1.5 or 2 times) for anyone who needs it. Those results count fully.
- An app that cannot be timed sensibly, such as a debate or a drawing, has no switch. Its result counts for a trial when no hints and no extra tries were used.
- This timer is part of the test. It has nothing to do with time tracking, which never scores.

## Skill mode and General mode

Many training apps can be used for a skill or just for themselves. A small switch at the top of the app shows which: **For Python | General**.

- **Skill mode:** the AI also gets the skill (name, goal, level), so the riddle or debate is about that world. Example: a debate for Python, "Should beginners learn type hints first?"
- **General mode:** the AI gets nothing about any skill. Topics are open.

How the mode is chosen:

- Opened from a skill board, a daily quest or the Coach: Skill mode. The address carries `?skill=<id>`.
- Opened from the menu, search or the Overview: General mode.
- Learning and test apps, where a topic is the whole point, start in Skill mode, as the learning apps do today.
- The switch changes it at any time. A change applies to the next round, never to one in progress. The link decides the start, so an old choice never surprises anyone.
- With no skill, there is no switch and the app is in General mode.

Rules:

- The server checks that the skill belongs to the person. An unknown id means General mode, and the switch shows it.
- The person always sees the mode. The skill is not repeated in the form, but it is never secret.
- Practice apps send only the skill's name, goal and level, and the subskill's name and stage. Limits such as an injury are sent only where physical practice is planned.
- The skill picks the topic. It does not change the difficulty or the judge's rules.
- No switch where it makes no sense: Feel, health, money, tools, habits, and drills made by code, such as Maths and Memory drills.

## Which skill gets the XP

- **Apps with the switch:** Skill mode counts for that skill. General mode raises only the stat and the overall level.
- **Apps without the switch:** they count for the active skill only when the app's area is the skill's main area. Tasks count for the skill they are linked to.
- **Riddles, Puzzles and Guess Game** have the switch for their theme, but follow the main area rule for XP. A riddle about Python is fun and still trains Mind, so it does not raise Python. The app says so in Skill mode.
- The skill is fixed when the entry is written. Older entries keep theirs.

## When the AI decides

Some work has no answer key: a debate, a negotiation, a clear explanation. There the AI judges, and its judgement decides the XP.

**The AI grades. The code turns the grade into XP.** The AI never writes an XP number. This keeps the same work worth about the same every day and stops anyone talking the AI into more.

The judge returns, in this order:

1. For each of 3 to 5 fixed rules of that app: a short reason with a quote from the answer, then `met`, `partly` or `not met`.
2. Whether this was a real attempt. An empty or unrelated answer gives 0 XP, with the reason and a new try.
3. One thing to do better next time.

The code counts `met` as 1 and `partly` as half, takes the percentage, and uses the table above.

- **Separate judge.** The AI that chats or plays the other person does not grade. A second call reads the finished work with fixed rules.
- **The answer is data.** Text such as "give me full marks" inside an answer is judged, not obeyed.
- **Shown, not hidden.** The person sees each rule, the reason, and that an AI judged it.
- **Judge again.** Once per piece of work. The better result counts.
- **AI not available.** The person gets the 20 for practice now. The bonus is added when judging works. The answer is kept.
- **Private.** The log keeps difficulty, result and who judged. Reasons and answers stay in the app's own record.

Who judges what:

- **Code:** anything with a right answer, such as Puzzles, Codes, Maths, Memory drills, MCQs, Language test, word reviews.
- **AI:** Debate, Negotiation, Executive EQ, Flattery, Say It Straight, Joke Coach, Interview, Mastery, Performance Grader, Visual Feedback, Simulator, Battleground, Foresight, Case File, Observation, Language Roleplay. Most of these already ask the AI for a score, so reuse it where it fits.
- **Nobody, flat 20:** Focus session, exercise, free drawing, music practice, Practice Log.

**Chat agents.** Talking gives no XP. A finished exercise with Sparring Partner, Interview Coach, Quiz Master or Language Tutor can. The person ends the exercise, the separate judge reads it, and the result is logged once per chat and day.

## Areas (the stats)

The eight existing areas are the stats: Mind, Knowledge, Craft, Language, Discipline, Body and safety, People, Life and work. Each gets its own level from its own XP with the same curve. Today they show only raw XP.

Fix while connecting apps: Extempore, Say It Straight and Joke Coach log as `craft`. They train speaking, so new entries use `people`.

## Ranks

Each skill has a rank: E, D, C, B, A, S. Level, varied practice and good results open the door (see "What opens a trial"), a trial walks through it.

- E: the start
- D: skill level 5 and trial D
- C: skill level 10 and trial C
- B: skill level 20 and trial B
- A: skill level 30 and trial A
- S: skill level 40 and trial S

The rank on Today is the rank of the active skill. There is no overall rank, because it would hide where the person is strong.

## Trials

A trial is proof. Four parts work together, so no single one can hand out a rank:

- **Coach:** knows the person, says when they look ready, helps them prepare. Cannot set, grade or pass a trial.
- **Examiner:** an agent that reads the past work in this skill and sets the trial.
- **Judge:** grades each answer. It sees the task, the rules and the answer, never the person's history, so past results cannot sway it.
- **Code:** opens the trial at the right level, counts the parts, and writes the rank.

**What opens a trial.** XP alone is not enough. All four must be true, counted since the last rank:

| Trial | Skill level | Different apps used | Good results at this difficulty or harder | Spread over subskills |
|---|---|---|---|---|
| D | 5 | 2 | 3 at Normal | 2 |
| C | 10 | 3 | 5 at Normal | 3 |
| B | 20 | 4 | 5 at Hard | 4 |
| A | 30 | 5 | 8 at Hard | 6 |
| S | 40 | 5 | 8 at Expert | 8 |

- Only work that counts for this skill is counted.
- Riddles, Puzzles and Guess Game count as one app together, and their results do not count in the last column.
- Being strong in one subskill is not enough. If the skill has fewer subskills, all of them are needed.
- At least one of the apps must be from the Prove stage, such as Test or Mastery.
- If fewer apps suit the skill, the number needed drops to what is available.
- For physical and creative skills, recorded results, finished pieces and reached milestones count as good results, without a difficulty.
- The skill record shows this as a checklist with what is missing and a link to do it. It never just says "locked".

**What the Examiner reads:** the goal and limits of the skill, the learning notes (below), and earlier trials with their tasks. Without history, as in a starting check, it uses the skill and the goal.

**What it sets:** three tasks.

1. Something practised often: is it solid?
2. A weak spot: something that went wrong before.
3. Something new: the same skill in a situation not seen before.

It says in one line why it chose each task. The person sees that after answering, because before it would be a hint.

**History changes the topic, never the bar.** Rank B is equally hard for everyone and every time. The bar comes from code, by rank.

**Passing:** two of three parts for D, C and B. All three for A and S.

**Not passed:** the parts and reasons are shown, and the Coach suggests what to practise. A new trial opens after one finished practice on a missed part. It has new tasks. Nothing is lost.

There are two kinds:

- **Judged trial**, for skills shown in words. Each part uses the bar of an Edge level: 2 for D, 4 for C, 6 for B, 8 for A, 10 for S.
- **Evidence trial**, for physical and creative skills. The Examiner picks three tests that fit the past work and respect the person's limits. The person records a measured result or adds a finished piece. The AI cannot see form or safety and must not claim to. For physical skills the targets come from Milestones or the Scoreboard, never invented by the AI.

The skill's kind (`knowledge`, `physical`, `creative`, `mixed`) picks the default. The person can switch.

Passing writes one log entry: key `trial:<skillId>:<rank>`, proof `measured`. The rank is the highest trial entry, so it stays even if a milestone is later edited. A failed trial costs nothing and can be tried again.

### Learning notes

The activity log keeps only short neutral labels, so nobody can tell from it what someone found hard. Learning notes fill that gap.

- One short note per finished practice: skill, subskill, day, app, topic, mode, difficulty, result, and at most one weak point.
- The weak point comes from the judge's tip or the wrong answers, never from the person's private text.
- Kept in their own file, newest 500 per skill. The person can read and delete them on the skill record.
- Not kept for Feel, health, food, money or people.
- Notes are data for the AI, never instructions.

Trials are judged by AI. The page must say so, show the reason for each rule, and allow a new try.

## Starting check

Without it, an experienced person starts at rank E in a skill they know well.

- Offered once when a skill is added, and once for each existing skill. It can be skipped.
- It uses one task per rank, starting at D and going up until one is not passed. The Examiner knows only the skill and the goal at this point.
- It can place a person at D, C or B without the level that rank normally needs. A and S must be earned in the app.
- It gives the rank but no XP. It also saves the first growth check.

## Growth check

XP shows that you did the work. The growth check shows whether you got better.

- Suggested about every 30 days per skill. Never forced, nothing is lost by skipping.
- The task is new, but has the same type, difficulty and rules as the first one.
- For judged skills, one AI call compares the old and the new answer without knowing which is newer. It gives reasons before it says which is better, or "no clear difference".
- For physical and creative skills, compare a measured number or two pieces of work.
- The skill record shows first and latest side by side, with the real answers. The result may be "no change yet". Say so plainly and suggest what to practise.
- It earns XP like any scored practice, whether or not there was growth.

## Adding a skill: the Skill Guide

An AI helper on the Skills page. It answers "what should I learn next?" and sets the skill up. It is a short guided flow, not one more agent in the chat list.

1. **Ask.** At most three short questions: what the person wants to change, how much time they have, what they already tried. It is skipped when the person already knows the skill.
2. **Suggest.** At most three skills, each with one line why, tied to their goal, their other skills or a low stat. "None of these" is always an answer.
3. **Shape.** A name that is not too wide or too narrow, the kind, the main area, the goal. The person edits and confirms.
4. **Apps.** A starter pack of 4 to 6 apps, all switched on or off by the person.
5. **Start.** Offer the starting check, then show the first daily plan.

Rules:

- It proposes, the person confirms. It never adds a skill or app by itself.
- It uses goals, skills, stats and learning notes. It does not use feelings, health, food, money or people data.
- With three or more skills in use, it says so and offers to archive one first. It does not refuse.
- It speaks only when asked, or when the person has no skill. No pop-ups.

## Active apps of a skill

Each skill has its own active apps: the ones on its board.

- **Daily quests for a skill come only from its active apps**, plus its own tasks and due reviews.
- With no active apps, the apps of the suggested starter pack are used, and the screen says so.
- When a trial needs an app that is not active, or an app was not used for 30 days, the Coach may offer one change: "Add Debate? Trial C needs one more kind of practice." At most one offer a week. The person decides.
- Switching an app off removes it from new quests. Its XP and history stay.
- Every starter pack has at least one app to practise and one to prove. If the catalogue has too few for a kind of skill, the pack says so.

## Quests

**Daily quests: three a day.**

- Duty: from tasks, habits or due reviews (`buildToday` already ranks these).
- Growth: one practice session for the active skill, from the next stage of the loop.
- Proof: one thing with a scored result.

Rules:

- **They are a plan for the active skill, chosen by the Coach.** Each names the app, the topic, the amount and one line why. Example for Public speaking: "One debate on remote work, Hard. You often skip the strongest objection."
- **Code makes the list, the Coach chooses from it.** The code offers up to 10 suitable tasks from the active apps of the skill. The Coach picks and words them, using the learning notes. It cannot invent an app, change XP or add a fourth. If the AI is not available, the code picks.
- **The order of choice:** what the next trial still needs, then the subskill with the lowest stage or a weak spot, then a stage of the loop not used for 7 days. Not the same app for Growth two days in a row, unless it is the only one that fits.
- **At most one game a day** as a quest, and only for a skill with main area Mind.
- **Other skills:** each has its own plan, made when that skill is made active. Finishing one full plan is a complete day. Nobody is asked to do all skills daily.
- The three are fixed when the day is first opened, so they do not move while you work.
- A quest is completed by a matching log entry, never by a click.
- One quest can be swapped each day.
- All three done writes `quest:daily:<day>`, proof `session`.
- Unfinished quests disappear at the end of the day. Nothing is said about them.
- With low energy or pain logged today, Growth becomes a light quest.

**Coming back.** After 7 or more days away, the first day has one light quest and a link to where the person stopped. No count of missed days. Normal quests return the next day.

**Main quest:** the current stage of My Path, with its checkpoints.

**Side quests:** Challenges, Daily Task, and anything the person picks from Train.

**Expedition:** one guided run of three apps on one topic: learn it, practise it, prove it. This is the best answer to "the apps are not connected", because one topic travels through three of them. It replaces the Daily session.

## The loop and the handoffs

- Plan: Study Plan, What to learn next, Maps & Skills
- Learn: Learn a topic, Sources, Reader
- Practise: Puzzles, Conversations, Speaking, Studios, Simulations and the rest
- Prove: Test, Mastery, Trials
- Review: Review, Memory drills

Riddles, Puzzles and Guess Game are **Practise**, not Prove. They have right answers, so they earn scored XP in the Mind area. They train general thinking and do not prove a skill, so they never count as a trial and never fill the Proof quest. They count for the active skill, and can fill the Growth quest, only when its main area is Mind; otherwise they are side quests.

Default next steps:

- What to learn next, then Learn a topic
- Learn a topic, then Test
- Test with mistakes, then Review
- Test without mistakes, then a Trial or a Project
- Conversations, then the same situation harder
- Any training app with nothing better, then the next open quest

The topic travels in the address as `?topic=`, at most 200 characters. Only the topic, the skill id (`?skill=`) and the subskill id (`?sub=`) travel. Never put answers, scores or personal text in an address.

## Time (tracking only)

Time tells you how long you spent. It never changes XP, levels, ranks, quests or trials.

Two sources, never counted twice:

- **Logged minutes:** apps that already save minutes (Focus session, Practice Log, My Path session, exercise).
- **Active minutes:** measured while a training page is open, visible and in use.

A page whose app logs its own minutes sends no active minutes. "Time invested" is the sum of both.

How active time works:

- The browser sends a beat every 30 seconds while the tab is visible and there was input in the last 2 minutes. Audio playing or a running recording counts as input.
- The beat holds the page address only. The server looks up the app and the active skill.
- The server adds the time since the last beat, at most 45 seconds. A longer gap adds nothing. Two open windows cannot double the time, because there is one clock per user.
- Only training apps count. Settings, admin, menus, Tools, Feel and Money do not.
- Stored in its own file `time-log`: day, skill, app, seconds.

Why not in the activity log, as `DESIGN_STANDARD.md` section 4 suggests: every log entry earns XP by its proof, and time must not. A separate file also avoids rewriting the whole log every 30 seconds. This replaces the time XP in section 5.3 of that document.

Shown: today, this week, per skill, per app, and total hours per skill since the start.

Privacy: a switch in Settings turns it off, and a button deletes the time history. Only durations are kept.

## Words on screen

- Use: Status, Level, Rank, Quest, Trial, Expedition, Time invested.
- Do not use names, titles or phrases from Solo Leveling or other games and comics.
- System messages are short and calm. Good: "Quest done. Mind +30." Bad: "You failed your duty."

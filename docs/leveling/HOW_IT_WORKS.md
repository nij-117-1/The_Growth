# How levelling works

The whole system in plain words: XP, levels, ranks, skills and your profile. For exact rules see `GAME_RULES.md`. If the two differ, `GAME_RULES.md` wins.

**[Now]** exists in the app today. **[Planned]** is not built yet.

## The short version

1. You add a skill and make it the active one.
2. You practise. Finished work gives XP.
3. XP raises levels. A level, varied practice and good results together open a trial.
4. Passing a trial raises the rank of that skill.
5. A growth check now and then shows whether you really got better.

XP says how much you worked. Rank says what you proved.

## Four numbers

- **Overall level** [Now]: all your XP together.
- **Stats** [Now as XP, levels Planned]: eight areas: Mind, Knowledge, Craft, Language, Discipline, Body and safety, People, Life and work.
- **Skill level** [Now]: XP from work that counts for that skill.
- **Skill rank** [Planned]: E, D, C, B, A, S, raised only by trials. There is no overall rank.

Time spent is shown next to them [Planned]. It never changes them.

## What changes what

| What you do | XP | Overall and stat | Skill level | Skill rank |
|---|---|---|---|---|
| Open an app, read, only chat | 0 | no | no | no |
| Tick a task or habit | 5, at most 30 a day | up | only if it belongs to the skill | no |
| Finish practice for your skill | 20 to 60 | up | up | no |
| Solve a riddle while learning Python | 20 to 60 | up (Mind) | no | no |
| Repeat the same exercise a 4th time that day | 0 | no | no | no |
| Pass a trial | as scored practice | up | up | up |
| Fail a trial | as scored practice | up | up | stays |
| Starting check | 0 | no | no | can start at D, C or B |
| Growth check | as scored practice | up | up | no |
| Log sleep, food, feelings, money | 0 | no | no | no |
| Miss a day or take a break | 0 | stays | stays | stays |

The amounts are planned. Today it is 5 for a tick, 20 for a session and 30 for any scored result.

## Which skill gets the XP

[Now] Every finished activity counts for the skill that is active at that moment, even when it has nothing to do with it.

[Planned] Training apps get a switch at the top: **For Python | General**.

- **Skill mode:** the AI uses your skill to choose the topic, and the XP counts for that skill. You get this when you open the app from a skill board or a daily quest.
- **General mode:** open topics, no skill involved. XP goes to the stat and the overall level. You get this when you open the app from the menu.
- **Games** (Riddles, Puzzles, Guess Game) can take their theme from your skill, but their XP goes to Mind. They count for a skill only when its main area is Mind.
- **Apps without a switch,** such as habits or exercise, count for the active skill only when their area is its main area.

Examples: a debate in Skill mode counts for "Python". A Python-themed riddle does not. It does count for "Problem solving" (main area Mind).

This is decided when the work is done. Switching skill later moves nothing. Older entries keep the skill they have.

## Subskills

[Planned] Python is not one thing. Each part keeps its own stage:

| Python | Last time | Try next |
|---|---|---|
| Functions | Hard, 9 of 10 | Expert |
| Classes | Normal, 6 of 10 | Normal again |
| Decorators | Easy, 3 of 10 | Easy again |

- Two good results in a row move a subskill up. Two poor ones move it down one step. You can always pick another difficulty.
- You manage them on the **Subskills page** of the skill: add, rename, merge, archive, set a focus, and practise or test one directly.
- In other apps you choose the skill and the part: **For Python: Decorators**. The AI then makes the riddle or debate about decorators. That is only the theme, so it does not change your stage. MCQs about decorators do.
- **Hints and extra tries cost some XP, never all of it.** A Hard riddle: 45 XP with no help, 33 with one hint or one extra try, 20 with more, 10 if you look at the answer without trying.
- **Practice mode:** no timer, hints and extra tries allowed, feedback after each question.
- **Test mode:** timer, no hints, one try, feedback at the end. Only these results open a trial, apart from apps that cannot be timed, such as a debate.

## A day, as an example

Active skill: Python, main area Knowledge.

- Tick a general habit: 5 XP. Overall and Discipline.
- Good result on a Hard MCQ set: 45 XP. Overall, Knowledge and Python.
- One Normal riddle, solved: 30 XP. Overall and Mind.

Total: 80 XP overall, 45 for Python. Python level 2 needs 100 XP, level 5 needs 1,000.

## How ranks go up

| Rank | Skill level needed | XP needed | Then pass |
|---|---|---|---|
| D | 5 | 1,000 | Trial D |
| C | 10 | 4,500 | Trial C |
| B | 20 | 19,000 | Trial B |
| A | 30 | 43,500 | Trial A |
| S | 40 | 78,000 | Trial S |

**You cannot get there with riddles and games.** A trial opens only when four things are there: the level, enough **different** apps, enough **good results on hard enough work**, and those results spread over enough **subskills**. For rank B that means level 20, 4 different apps, and 5 good results at Hard in 4 subskills. The three games count as one app, share a limit of 3 paid rounds a day, and never count as good results here.

Who does what in a trial:

- **Coach** knows you and says when you look ready.
- **Examiner** reads your past work and sets three tasks: one you practised often, one weak spot, one new situation.
- **Judge** grades your answers without seeing your past.
- **The app** opens the trial at the right level and gives the rank.

Your past decides **what** you are asked, never **how hard** the rank is. D, C and B need two of three tasks, A and S need all three. If you miss, you practise what was missing and get a new trial.

For this the app keeps short **learning notes**: topic, result and one weak point per practice. You can read and delete them.

Skills shown in words use a judged trial. Physical and creative skills use evidence, such as a measured result or a finished piece. A rank is never taken away.

## What to do today

The Coach gives each skill its own daily plan [Planned]: three quests with an app, a topic and a reason. For Public speaking it could be:

1. **Duty:** review the 5 cards that are due.
2. **Growth:** one debate on remote work, Hard. You often skip the strongest objection.
3. **Proof:** explain one idea in Say It Straight and get it judged.

All three come from the apps you switched on for that skill. The Coach looks first at what your next trial still needs, then at your weak spots. You can swap one. The plan for your active skill is enough for one day.

## How skills are added

**Not sure what to learn? Ask the Skill Guide** [Planned]. It asks up to three questions, suggests up to three skills with a reason, fills in the form with you, and switches on 4 to 6 starter apps. You confirm every part.

**Active apps** [Now as a board, use in the daily plan Planned]: each skill has its own set of apps. The daily plan picks only from these. When a trial needs something else, the Coach offers to add one app.

[Now]

- From the Skills page, the skill switcher, the Learn page, or by setting a goal. Setting a goal creates or updates a matching skill and makes it active.
- You give a name and a kind: knowledge, physical, creative or mixed.
- Optional: goal, your level, hours per week, equipment, things to respect such as an injury, and a note.
- Up to 50 skills, one active at a time. Your first skill becomes active by itself.
- The learning apps and chat agents give these details to the AI as background. Most practice apps, such as Riddles and Debate, do not use them yet.

- A new board offers starter packs, and the app manager suggests apps in a short chat.

[Planned]

- One more choice, the **main area**. The app suggests it and you can change it. A change affects new work only.
- An optional **starting check**. "Advanced" in the form shapes exercises but never gives a rank. Only the check does.
- **Archive** next to Delete. Today, deleting a skill hides the saved work tagged with it. Archive hides the skill and keeps everything, so it can come back.

Advice: work on one to three skills at a time. Use real skills ("Public speaking"), not topics inside them ("Opening lines").

## Your profile

[Now] It is split up:

- Account: name, email, password.
- Skills: goal, level and limits, stored per skill.
- Status window: overall level and stats, only when the Quest system is on.

[Planned] One **Profile** page, opened from the account menu:

1. **Who you are:** display name, overall level, eight stats.
2. **Your skills:** rank, level, time spent and next trial for each.
3. **Your proof:** trials passed, growth checks, best work.
4. **About you**, optional: hours per week in total, and things every skill must respect. You write it once instead of once per skill. A skill's own details win where they differ.

The numbers are calculated from the log and trials, so they cannot be edited. "About you" can always be edited or emptied. It is sent to the AI only as background, and the page says so. Do not store more health detail than the exercises need.

## Where it lives in the code

- XP and levels: `features/activity-log/lib/xp.ts`
- Log and skill tag: `features/activity-log/lib/store.ts`
- Skills: `features/master-subject/` (the code calls a skill a "master subject")
- Goal: `features/goal/`
- Account: `features/identity/`
- Skill dashboard: `features/skill-workspace/`

Paths are under `webui/src/`.

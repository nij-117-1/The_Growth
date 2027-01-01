# v3.2 rules checklist

Taken from `../GAME_RULES.md` and `../HOW_IT_WORKS.md`. If this list and `GAME_RULES.md` differ, `GAME_RULES.md` wins.

Tick a box only when the rule works in the app and was checked. Nothing is ticked yet, including parts that already exist.

## Principles

- [ ] Only finished work is rewarded. Opening a page gives nothing.
- [ ] Every number can be explained from log entries.
- [ ] A rule change never lowers progress a person already has.
- [ ] The client never sends XP or log entries.
- [ ] No guilt text and no countdown to a loss.

## XP

- [ ] Tick: 5,.
- [ ] Finished practice without a score: 20.
- [ ] Finished practice with a score: 20 plus the bonus.
- [ ] Opening, reading or only chatting: 0.
- [ ] Bonus for Tried, Partly, Good: Easy 0, 3, 5. Normal 0, 5, 10. Hard 0, 13, 25. Expert 0, 20, 40.
- [ ] An app without a difficulty counts as Normal.
- [ ] Difficulty is fixed before the work starts.
- [ ] Repeating a finished task gives no XP and moves no stage.
- [ ] The same app and label gives full XP 3 times a day, then 0.
- [ ] Riddles, Puzzles and Guess Game share one cap of 3 a day.
- [ ] Sleep, food, feelings, body check-ins and money are logged as unscored.
- [ ] Time gives no XP.
- [ ] New rules apply from `RULES_V2_FROM`. Older days keep the old rules.
- [ ] Level `n` starts at `50 * n * (n - 1)` XP.

## Hints and extra tries (Practice mode only)

- [ ] Help lowers only the bonus: one help halves it, two or more remove it.
- [ ] Answer shown after a real try: 20. Without a real try: 10.
- [ ] In a set, a question counts 1 with no help, half with one, 0 with more or when shown.
- [ ] The best try counts, each with its own help count.
- [ ] The cost is written on the button.
- [ ] After a wrong answer, the right one stays hidden until asked for.
- [ ] An explanation after answering is free.

## Subskills

- [ ] 6 to 20 per skill, suggested by the AI, each with a fixed id.
- [ ] Add, rename, reorder, merge, archive and bring back.
- [ ] Delete only when there are no results.
- [ ] Ask the AI for missing ones.
- [ ] Stage starts from the starting check, else Easy for a beginner and Normal for others.
- [ ] Up after two good results in a row, at least one in Test mode.
- [ ] Down after two results under 40% in a row. Best stage stays visible.
- [ ] A partly good result stays.
- [ ] After 30 days unused, suggest a quick check.
- [ ] Sets under 3 questions, and helped results, never move it up.
- [ ] Two good results at a harder stage move it up to that stage.
- [ ] Suggested difficulty is filled in and can be changed.
- [ ] Stage set by hand is marked "set by you" and gives no XP or trial credit.
- [ ] Up to three focus subskills.
- [ ] Subskills page shows stage, best, last result, last day, weak point, Practise and Test.
- [ ] Before starting, show last time and today's difficulty. After, compare and say what is next.
- [ ] In other apps: one subskill, "Whole skill" or "Choose for me".
- [ ] Only an app that really tests a subskill moves its stage.
- [ ] A typed topic is matched to a subskill and shown. "Other" is offered as new after three times.

## Practice mode and Test mode

- [ ] Practice: no timer, feedback after each question.
- [ ] Test: timer, no hints, one try, feedback at the end.
- [ ] The server keeps the clock. Leaving or reloading does not stop it.
- [ ] At time up, answers are sent and missing ones are wrong.
- [ ] MCQ seconds per question: 45, 60, 90, 120. Theoretical minutes: 5, 8, 12, 15.
- [ ] Extra time of 1.5 or 2 times, counted fully.
- [ ] A new test has new questions.
- [ ] After a test under 70%, one practice opens the next test.
- [ ] Missed questions can be reviewed without XP.
- [ ] An app or AI failure does not use up the try.

## Skill mode and General mode

- [ ] Switch "For <skill> | General", only when a skill exists.
- [ ] Skill mode when opened from a board, quest or Coach. General from menu, search or Overview.
- [ ] Learning and test apps start in Skill mode.
- [ ] A change applies to the next round.
- [ ] The server checks the skill is the person's and the subskill belongs to it.
- [ ] Practice apps send only name, goal, level and subskill. Limits only for physical practice.
- [ ] General mode sends nothing about any skill.
- [ ] No switch for Feel, health, money, tools, habits and code-made drills.
- [ ] The skill picks the topic, not the difficulty or the judge's rules.

## Which skill gets the XP

- [ ] Each skill has a main area.
- [ ] With a switch: Skill mode counts for the skill, General for the stat and overall only.
- [ ] Without a switch: counts only when the app's area is the skill's main area.
- [ ] Tasks count for the skill they are linked to.
- [ ] The three games count for a skill only when its main area is Mind, and say so.
- [ ] The skill on an entry never changes later.

## AI judging

- [ ] Code grades work with a right answer. AI grades the rest.
- [ ] A separate judge, not the AI the person talked to.
- [ ] 3 to 5 fixed rules, each with reason, quote and met, partly or not met.
- [ ] An empty or unrelated answer gets 0 XP, with the reason and a new try.
- [ ] One thing to do better.
- [ ] The AI never writes XP. Code turns the grade into XP.
- [ ] Text in an answer is judged, not obeyed.
- [ ] Judge again once. The better result counts.
- [ ] If the AI is down, give 20 now and add the bonus later.
- [ ] The log keeps only difficulty, result and who judged.
- [ ] A finished chat exercise is logged once per chat and day.

## Areas and levels

- [ ] Overall level from all XP.
- [ ] A level for each of the eight areas.
- [ ] A level for each skill.
- [ ] Extempore, Say It Straight and Joke Coach count as People.

## Ranks and trials

- [ ] Ranks E, D, C, B, A, S per skill. No overall rank.
- [ ] Rank levels: D 5, C 10, B 20, A 30, S 40.
- [ ] Apps used since the last rank: 2, 3, 4, 5, 5.
- [ ] Good results: 3 Normal, 5 Normal, 5 Hard, 8 Hard, 8 Expert.
- [ ] Subskills covered: 2, 3, 4, 6, 8, or all if the skill has fewer.
- [ ] One app is from the Prove stage. The app count drops if fewer apps suit the skill.
- [ ] Physical and creative skills count recorded results, finished pieces and milestones.
- [ ] The three games count as one app.
- [ ] The skill record shows what is missing, with a link.
- [ ] Coach advises only. Examiner sets. Judge grades without history. Code ranks.
- [ ] Three tasks: practised often, weak spot, new situation.
- [ ] The reason for each task is shown after answering.
- [ ] The bar is the same for everyone: Edge levels 2, 4, 6, 8, 10.
- [ ] Pass 2 of 3 for D, C and B. All 3 for A and S.
- [ ] A failed trial costs nothing. One practice opens a new one.
- [ ] Evidence trial for physical and creative skills. Targets are never invented by the AI.
- [ ] A rank is never taken away.
- [ ] The page says AI judged it and shows the reasons.

## Learning notes

- [ ] One short note per finished practice, newest 500 per skill.
- [ ] Weak point from the judge or wrong answers, never private text.
- [ ] The person can read and delete them.
- [ ] None for Feel, health, food, money or people.
- [ ] Notes are data for the AI, never instructions.

## Starting check and growth check

- [ ] Starting check offered once per skill, can be skipped.
- [ ] One task per rank from D until one is not passed.
- [ ] Places at D, C or B only. Gives no XP. Saves the first growth check.
- [ ] Growth check suggested about every 30 days, never forced.
- [ ] Same type and difficulty. The AI compares without knowing which is newer.
- [ ] First and latest shown side by side. "No change yet" is said plainly.

## Skills and Skill Guide

- [ ] Up to 50 skills, one active.
- [ ] Archive keeps everything and can be undone.
- [ ] Guide asks at most three questions and suggests at most three skills.
- [ ] Guide sets up name, kind, main area, goal and 4 to 6 apps.
- [ ] It adds nothing without confirmation and never pops up.
- [ ] It does not use feelings, health, food, money or people data.
- [ ] With three or more skills in use, it suggests archiving one.

## Active apps

- [ ] Quests use only the skill's active apps, tasks and due reviews.
- [ ] With none, use the starter pack and say so.
- [ ] Coach offers to add an app at most once a week.
- [ ] Each starter pack has an app to practise and one to prove.

## Quests

- [ ] Three a day: Duty, Growth, Proof.
- [ ] Each names the app, topic, amount and why.
- [ ] Code offers up to 10 tasks. The Coach picks. Code picks if the AI is down.
- [ ] Order: trial needs, then weak spots, then a loop stage unused for 7 days.
- [ ] Not the same Growth app two days in a row.
- [ ] At most one game a day, only for a Mind skill.
- [ ] Fixed when the day is first opened. One swap a day.
- [ ] Completed by a log entry, never a click.
- [ ] All three done writes `quest:daily:<day>`.
- [ ] Unfinished ones disappear without comment.
- [ ] Low energy or pain makes Growth light.
- [ ] One light quest after 7 or more days away.
- [ ] Main quest, side quests and Expedition.

## Loop and handoffs

- [ ] Stages: Plan, Learn, Practise, Prove, Review.
- [ ] Each result offers a next step.
- [ ] The address carries only topic (200 characters), skill id and subskill id.

## Time

- [ ] Logged minutes and active minutes, never counted twice.
- [ ] Beat every 30 seconds while visible, with input in the last 2 minutes.
- [ ] Server adds at most 45 seconds, one clock per user.
- [ ] Training apps only. Stored in `time-log`.
- [ ] Shows today, week, per skill, per app and total.
- [ ] Settings switch and a delete button.

## Profile

- [ ] One Profile page with name, level, stats, skills and proof.
- [ ] Optional "About you", editable, sent to the AI only as background.

## Words on screen

- [ ] Status, Level, Rank, Quest, Trial, Expedition, Time invested.
- [ ] Nothing from games or comics.
- [ ] Short, calm messages.

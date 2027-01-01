# Merge map

These are proposals. **Merge a group only when `MERGE_DECISIONS.md` says `yes` for it.** Otherwise its apps stay separate and are only connected.

Every catalogue address appears once on an `Apps:` line. If all groups are approved, 139 addresses become 63 entries.

How to read a group:

- **Home**: the page that stays. The others become tabs on it (`?tool=`).
- **Apps**: every address in the group, the home first when it is one of them.
- **Work**: what the merge needs beyond tabs.

Rules for every merge: no feature is lost, stored data keeps its format and file, the old address redirects to the right tab. The integrator edits the shared files (see `AGENT_BRIEF.md`).

## Two ways to merge

- **Tabs:** for views of the same thing, such as Progress and Activity log. The page opens on the first tab.
- **Choose first:** for different activities that belong together, such as a riddle and a puzzle. The page opens with one card per activity: its name, one line on what it is, and a small example. Each activity keeps its own screen, settings, history and name.

Rules for "Choose first":

- The last choice is marked, but the person still chooses. "Surprise me" picks one.
- A link with `?tool=` opens the activity directly. Daily quests, search, skill boards and old addresses use it, so nobody gets an extra click there.
- Inside an activity, a clear way back to the choice.
- Search still finds each activity by its own name.
- The log and the daily plan name the activity ("Riddle"), not the group.

Choose first: G07, G08, G10, G12, G13, G14, G20. All other groups use tabs.

## A. Merges that fix the "many homes" problem

### G01 Quest board
- Home: `/dashboard`
- Apps: `/think/session` `/create/daily-task` `/test-yourself/challenges`
- Why: three different "do this today" generators. They become sources of quests.
- Work: the pages stay reachable from the quest. They leave the catalogue.

### G02 Skill record
- Home: `/skills/[id]` (new page)
- Apps: `/organise/practice-log` `/gym/edge` `/learn/milestones` `/test-yourself/scores` `/work/career/choose`
- Why: practice time, trials, "can do" proof and numbers are four views of one skill, kept in four places.
- Work: step S08. "Choose a skill" becomes the empty state of `/skills`.

### G03 Progress
- Home: `/growth`
- Apps: `/personal/review` `/personal/log`
- Why: overview, log and weekly review are one question: how am I doing?
- Work: step S10. Adds the Time tab. `/gym/progress` moves in too.

### G04 Goals
- Home: `/tasks/promise-land`
- Apps: `/tasks/promise-land` `/personal/promises` `/path/map`
- Why: goals, promises to yourself, promises to others and the path to the goal sit in three places.
- Work: tabs My goal, Path, Promises to me, Promises to others. The goal form at `/start` opens from here.

### G05 Tasks
- Home: `/tasks`
- Apps: `/tasks` `/tasks/reminders` `/learn/tasks`
- Why: two task lists, and the second one never shows on Today.
- Work: Learning Tasks becomes a tab with its own store. Today counts its open items.

### G06 Habits
- Home: `/tasks/daily-schedule`
- Apps: `/tasks/daily-schedule` `/tasks/counters`
- Why: a counter with a daily target is the same thing as a counted habit.
- Work: show counters as a tab. The countdown half moves to G07.

### G07 Timer
- Home: `/think/focus-session`
- Apps: `/think/focus-session` `/personal/body/timer`
- Why: focus, exercise, countdown and practice-round timers are separate clocks.
- Work: one timer with modes Focus, Exercise, Rounds, Countdown. Each mode keeps its own save action.

## B. Training merges

### G08 Riddles & Puzzles
- Home: `/think/puzzle`
- Apps: `/think/puzzle` `/think/riddle` `/think/guess-game`
- Why: one place for "I want to play something for my mind".
- Style: choose first (owner's idea, 2027-01-01). Riddles and puzzles are different things and stay different.
- Cards:
  - Riddle: words with a hidden meaning. Find the trick.
  - Puzzle: rules and clues. Work it out step by step.
  - Guess Game: find the secret word, film or person from hints.
- Work: Puzzles also offers the type "Riddle" today, so a riddle can be made in two apps. Take that type out of Puzzles for new games and point to Riddles. Saved ones still open. "Wordplay" is in both too: keep it in Riddles only.

### G09 Codes
- Home: `/think/codes`
- Apps: `/think/codes` `/think/codes/signals` `/think/codes/stego`
- Why: already under one address, but listed as three apps.

### G10 Detective
- Home: `/think/deduction`
- Apps: `/think/deduction` `/think/cross-examine` `/think/observation-trainer`
- Why: notice, question, conclude. Three parts of one skill.

### G11 Judgement
- Home: `/think/foresight-trainer`
- Apps: `/think/foresight-trainer` `/think/bias` `/personal/decisions`
- Why: practise a decision, spot the bias, then check your real decisions.

### G12 Simulations
- Home: `/think/simulator`
- Apps: `/think/simulator` `/think/battleground`
- Why: both are scored scenarios. Battleground is one with an opponent.

### G13 Conversations
- Home: `/communicate/real-situations`
- Apps: `/communicate/real-situations` `/communicate/everyday-talk` `/communicate/hard-talk` `/communicate/negotiation` `/communicate/executive-eq` `/communicate/flattery-trainer`
- Why: six apps where the AI plays the other person. People pick by situation, not by app.
- Work: start with one situation picker that opens the right engine. Do not merge the engines.

### G14 Speaking
- Home: `/communicate/extempore`
- Apps: `/communicate/extempore` `/communicate/clarity-trainer` `/communicate/joke-coach`
- Why: you speak or write, then get told what to cut.

### G15 Everyday language
- Home: `/linguistic/everyday`
- Apps: `/linguistic/everyday` `/linguistic/snap`
- Why: words for real places, from a list or from a photo.

### G16 Listening
- Home: `/linguistic/overheard`
- Apps: `/linguistic/overheard` `/linguistic/numbers`

### G17 Word and sentence of the day
- Home: `/linguistic/word-of-the-day`
- Apps: `/linguistic/word-of-the-day` `/linguistic/sentence-of-the-day`

### G18 Language test
- Home: `/linguistic/language-tester`
- Apps: `/linguistic/language-tester` `/linguistic/language-tester/fib` `/linguistic/language-tester/challenge`
- Why: one feature folder already, three menu entries.

### G19 Creative exercises
- Home: `/create`
- Apps: `/create` `/create/idea-gym` `/create/mixer`
- Why: the hub already lists the other two.

### G20 Craft studios
- Home: `/create/studio`
- Apps: `/create/studio` `/create/studio/figure-timer` `/create/studio/colour-trainer` `/create/studio/ear-trainer` `/create/studio/rhythm-trainer` `/create/studio/metronome` `/create/studio/chord-player` `/create/studio/recorder`
- Why: tools of a studio, not apps. They keep their pages and leave the catalogue.

### G21 Learn a topic
- Home: `/learn/adaptive-tutor`
- Apps: `/learn/adaptive-tutor` `/learn/key-points` `/learn/course-builder`
- Why: the same need at three depths: key points, an explanation, a full course.
- Work: one topic box shared by all tabs. "Go deeper" moves to the next tab with the topic.

### G22 What to learn next
- Home: `/learn/topic-suggestions`
- Apps: `/learn/topic-suggestions` `/learn/pareto-topics` `/learn/topic-of-the-day`
- Why: `topic-suggestions/lib/handoffs.ts` already links all three.

### G23 Sources
- Home: `/learn/resource-suggestor`
- Apps: `/learn/resource-suggestor` `/learn/trends` `/learn/arxiv`
- Why: find something to read: courses, news, papers. "Read later" opens the Reader.

### G24 Review
- Home: `/remember/memory-revision`
- Apps: `/remember/memory-revision` `/remember/memory-helper` `/remember/memory-questions` `/remember/memory-quiz`
- Why: make cards, keep cards, review cards. The due queue already joins them.
- Work: log one entry per quiz day, not one per answer (see `GAME_RULES.md`).

### G25 Memory drills
- Home: `/remember/memory`
- Apps: `/remember/memory` `/remember/memory/palace`

### G26 Test
- Home: `/test-yourself/mcq`
- Apps: `/test-yourself/mcq` `/test-yourself/theoretical` `/test-yourself/solve-mcq` `/test-yourself/expert-answer` `/test-yourself/grader`
- Why: four of the five already share `practice/testing-portal`.
- Work: wrong answers can be sent to Review (G24).

### G27 Maths
- Home: `/think/maths`
- Apps: `/think/maths` `/think/coach`

### G28 Career
- Home: `/work/career`
- Apps: `/work/career` `/work/career/cv` `/work/interview` `/path/known`
- Why: find the job, write the CV, practise the interview, build a reputation. A job card can open the interview for that job.

## C. Personal merges

### G29 Feel
- Home: `/personal/feel`
- Apps: `/personal/feel` `/personal/feel/stress` `/personal/feel/pause` `/personal/feel/wait` `/personal/feel/bounce-back` `/personal/feel/check-in` `/personal/feel/patterns` `/personal/motivation`
- Why: one entry, eight pages. "Stressed now" stays one tap from Today.
- Work: calm design here. No XP and no quest pressure on these pages.

### G30 Body
- Home: `/personal/body`
- Apps: `/personal/body` `/personal/body/sleep` `/path/recovery`
- Why: sleep already copies its hours into the recovery log, so the data is half merged.

### G31 Food
- Home: `/personal/food-diary`
- Apps: `/personal/food-diary` `/personal/nutrition` `/personal/ingredients` `/personal/recipe-finder`
- Work: a scanned meal or a cooked recipe can be added to the diary.

### G32 Money
- Home: `/personal/money-first-step`
- Apps: `/personal/money-first-step` `/money/practice` `/personal/budget` `/personal/calculators`

## D. Apps that stay as they are

They still get the Finish panel and a next step when they are training apps.

### K01 Training
- Apps: `/think` `/communicate/debate` `/communicate/confidence-builder` `/communicate/chat-rooms` `/linguistic/today` `/linguistic/words` `/linguistic/sounds` `/linguistic/patterns` `/linguistic/roleplay` `/create/story-sayer` `/create/visual-feedback` `/learn/roadmap` `/learn/knowledge-map` `/learn/how-to-be-1-percent` `/learn/reader` `/test-yourself/mastery` `/wellbeing/martial-arts` `/work/projects`

### K02 Personal
- Apps: `/personal/notes` `/personal/brain-check-in` `/path/coach` `/personal/trip-checklist`

### K03 Tools (outside the game)
- Apps: `/general/web-search` `/general/diagram` `/general/vision` `/general/charts` `/general/markdown-viewer` `/general/live-transcription` `/general/text-to-speech` `/general/ai-detector` `/general/rss/viewer`

## E. Pages to retire as homes

Redirect them once their replacement works. They are not in the catalogue today.

- `/path` (Today's Training): becomes a quest that opens the session. The session page stays.
- `/gym`: its exercise picker feeds the quests. `/gym/x/[id]` and `/gym/work` stay.
- `/utilities` and `/tools`: replaced by the Tools area.
- `/learn` and `/learn/tools`: replaced by Train and Skills.

## Order of value

Do these first: G02, G01, G03 (they create the single system), then G26 with G24 (learn, test, remember in one line), then G13, G21, G05, G29. The rest is tidying.

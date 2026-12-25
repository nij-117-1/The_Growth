# Mind skills: thinking, learning, maths and creativity

## Summary

**Verdict:** the app gives real, repeatable practice for memory, pattern puzzles and idea making. It is weaker at teaching a skill from the start and showing that you got better.

**Scores**
- Logical thinking, problem solving and decisions: 6/10
- Learning how to learn, focus, memory and practice: 6/10
- Maths: 3/10
- Creativity: 6/10

**Biggest gap:** there is no beginner-to-competent path for any of these four skills. The drills get harder, but nobody explains the method first, and there is no picture of progress over weeks. Maths is the clearest case: it is a quick quiz, not a course.

This report comes from reading the code. The app was not run.

## Who the user is and what they need

An assumption: an adult or older student with 5 to 20 minutes a day who wants to think more clearly, remember more, stop freezing at numbers and have better ideas. They may feel they are "bad at maths" or "not creative".

They need to know where they stand, learn one method, practise it, be told honestly how they did, see change after a few weeks and use it on a real problem.

## Logical thinking, problem solving and decisions: 6/10

**What helps today**
- A clear home for it: Mind Gym, then Think, with a "Daily Mix" of 8 questions (`src/features/gym/think/lib/drills.ts:14`).
- Sequences, picture grids, ordering clues, shape turning and paper folding, each with 5 levels. Two right moves you up and one wrong moves you down (`src/features/gym/think/lib/progress.ts:58`).
- Code checks the answers, and every question explains why (`src/features/gym/think/components/Trainer.tsx`).
- The app says plainly that this is not an IQ test.
- "Argument Checker" and "Problem Solving Lab" apply a named method, such as five whys or working backwards, to an everyday or real problem, with AI coaching (`src/features/gym/think/exercises.ts`).
- Extra decision practice: Bias Trainer, Foresight Trainer, Battleground, puzzles and riddles (`src/app/(authenticated)/gym/think/page.tsx:12`).
- A monthly check-in includes 6 reasoning items at a fixed difficulty, compared with your first and last (`src/features/gym/check/lib/check.ts`).

**Where it falls short**
- Methods are named in one sentence inside the task. There is no short lesson, worked example first, or order to learn them in.
- Argument Checker and Problem Lab have no levels.
- Drill progress keeps only your level and last 20 right or wrong answers, with no dates (`src/features/gym/think/lib/progress.ts:14`). You cannot see "last month against now".
- Decisions are practised on invented scenarios. I found no decision journal where you write a real choice, your expected result and how sure you are, then check later. I searched for "decision journal", "decision log", "premortem" and "expected value".
- The extra tools sit in a list called "More practice tools" and do not feed one view of the skill.

**How to make it better**
- Add a small "Methods" path: break it down, work backwards, find the cause, weigh options, test an assumption. Each has a 2-minute example, three practice problems and one real use.
- Add a Decision Journal with a follow-up reminder. This gives the only honest feedback on judgment: what really happened.
- Keep a dated result per session and draw one simple trend.

## Learning how to learn, focus, memory and practice: 6/10

Memory alone would be about 7. Focus and learning how to learn pull it down.

**What helps today**
- Memory Gym teaches a technique with each drill: words, numbers, names and faces, lists and a memory palace (`src/features/gym/memory/lib/exercises.ts`).
- Levels move from your own results (`src/features/gym/memory/lib/levels.ts`).
- Spaced review is built in: a miss comes back at once, a right answer returns after 1, 3, 7, 14 then 30 days (`src/features/learning/memory-questions/lib/review.ts:18`).
- Saved sets open in "recall first, then reveal" mode when due (`src/features/learning/memory-revision/README.md`).
- A 3-step daily session: review, one memory exercise, one thinking drill (`src/features/gym/practice/lib/session.ts`). The wording is kind: "Missed a day? Just carry on."
- A practice log and timer carries one goal into the next session (`src/features/practice/practice-log`).

**Where it falls short**
- The app uses good learning methods but does not teach them. I found no lesson on recall practice, spacing, mixing topics, sleep and breaks, or how to plan practice.
- Focus is mostly three short games (digits, grid patterns, spotting letters; `src/features/gym/think/lib/focus.ts`). Those train those games. I found no focus-session feature that sets one task, counts distractions and asks how it went. The practice timer could serve, but it is not presented for study.
- The "thinking drill" step is marked done after **one** answered question, not one drill, because each answer is logged and any log entry today counts (`src/features/gym/think/actions.ts:27`, `session.ts:27`).
- Memory is trained on made-up lists. The drills do not prompt you to use the technique on your own names or facts.
- Memory results show level and last round only (`levels.ts`), not a trend.

**How to make it better**
- Add a "How to learn" starter of 5 short lessons, each ending in an action inside the app.
- Add a Focus Session: name the task, choose 10 to 45 minutes, tap when distracted, rate the result. Reuse the existing timer.
- After a memory drill, offer "Now use it on something of yours" and save it to spaced review.
- Mark the thinking step done only when the set is finished.

## Maths: 3/10

**What helps today**
- "Number Sense": 6 questions of mental maths and estimation (`src/features/gym/think/lib/drills.ts:17`).
- Adding and subtracting, then multiplying, then percentages (`src/features/gym/think/lib/number.ts:6`).
- Each answer shows a shortcut, such as building a percentage from 10%.
- An optional timed mode shows your time against your usual, with no countdown.
- You can ask the AI tutor or explainer about any maths topic (not tested).

**Where it falls short**
- One single level covers everything. Percentages only appear at levels 4 and 5, so you cannot choose to practise them.
- No division, fractions, ratios, percentage change, discounts, interest or unit conversion in the drills.
- No probability or statistics practice at all. I searched the features folder for both words and found only unrelated uses.
- Estimation is only multiplication (`number.ts:41`).
- Answers are multiple choice with close options, so guessing and last-digit tricks work (`src/features/gym/think/lib/options.ts:19`).
- No starting test, lessons or real-life word problems. The monthly check-in has no maths part.

**How to make it better**
- Make a Maths track with its own topics and levels: the four operations, fractions, percentages, ratios, chance, reading data.
- Add a 3-minute placement quiz that says where to start.
- Generate questions from code, as now, with typed answers. Use real settings: a bill, a sale, a loan, a news chart, a medical test result.
- After a wrong answer, show the worked steps and give a similar question.
- Bring missed question types back using the existing review schedule.

## Creativity: 6/10

**What helps today**
- Six exercises: Idea Gym, Creative Challenge, Idea Mixer, Reinvent It, Creative Unblock and Inspiration Journal (`src/features/gym/create/exercises.ts`).
- Idea Gym teaches the right habit, list first and judge later, with a 1, 3 or 5 minute timer (`src/features/gym/create/components/IdeaGym.tsx:69`).
- Offline making is included: paper, drawing, objects on the table, with photo or text.
- Ready-made tasks mean it works without AI.
- Saved work and first-against-latest pairs are kept in "My work" (`src/features/gym/journey/lib/progress.ts:42`).
- Studio adds craft practice such as colour, ear and rhythm trainers.

**Where it falls short**
- No levels or path. A tenth session looks like the first.
- Only about 6 ready tasks per exercise without AI, so they repeat quickly.
- Progress is old text beside new text. The app does not track simple signals such as number of ideas, variety of idea types, or finished pieces.
- No techniques are taught in order, and no prompt to return to an idea and make or test it in real life.

**How to make it better**
- Add a 4-week path: many ideas, different kinds of ideas, combining, limits, improving, shipping one small thing.
- Show "ideas per round" and "kinds of ideas" over time, described as practice counts, not a creativity score.
- Add "Try it this week" to a chosen idea, then ask what happened.
- Add many more offline starter tasks.

## A shared problem: goals and daily picks

- The Gym "today's pick" chooses only from written and craft exercises. Think drills, memory drills and the check-in are not in that list (`src/features/gym/catalog.ts:8`, `src/app/(authenticated)/gym/page.tsx:47`). Someone who chooses "Clear thinking" is offered the two written Think exercises, not the drills.
- The goal choices are ideas, a craft, clear thinking and feelings (`src/features/gym/journey/lib/profile.ts:13`). Memory, focus and maths cannot be chosen.
- The activity log and XP screen is linked, but nothing records into it: `recordActivity` is defined (`src/features/activity-log/lib/store.ts:35`) with no caller. None of this practice appears there.

## What to build next

1. **Skill paths with a starting check.** One page per skill: where you are, the next lesson, today's practice. Benefit: people know what to do and why. Effort: L. Impact: high.
2. **A real Maths track** (topics, percentages on their own, chance and data, typed answers). Benefit: the weakest skill becomes learnable. Effort: M. Impact: high.
3. **"My progress" over time** for drills, memory and ideas, with dated session results. Benefit: a reason to come back and honest feedback. Effort: M. Impact: high.
4. **Focus Session and "How to learn" lessons.** Benefit: helps every other skill and daily life. Effort: M. Impact: high.
5. **Decision Journal with later follow-up.** Benefit: judgment is checked against real life. Effort: S to M. Impact: medium to high.

## Fix first

- Mark the daily thinking step done only after a full drill (S).
- Let today's pick include drills and memory, and add memory, focus and maths as goals (S to M).
- Connect Think, Memory and Create saves to the activity log, or hide the log until something feeds it (S). The connection steps are already written in `src/features/activity-log/README.md`.
- Before adding history charts, start saving dated session results, because past data cannot be rebuilt from levels (S).

## Bold ideas (untested)

- **Real-life mission:** after each drill, one small offline task, such as "estimate your shopping total before paying". The next day you enter how close you were.
- **How sure are you?** Ask for confidence on answers and show whether "90% sure" is right 9 times in 10. This trains probability and judgment together.
- **One problem, four lenses:** bring a real problem and pass it through logic, numbers, memory of past cases and idea generation.
- **Teach it back:** after learning something, explain it from memory and let the AI point to the gaps.

## Open questions and not checked

- Which matters most to you first: maths, focus or visible progress?
- The app was not run, so screen layout, phone use and AI feedback quality were not checked.
- I did not read the inside of Bias Trainer, Foresight, Battleground, Challenge Giver, tutor, Guides or most Studio tools, so I cannot say what history or levels they keep.
- Mind Gym drills measure practice on those tasks. Nothing here shows they transfer to general intelligence, and the app is right not to claim it.
- No outside research was used. Suggestions are design judgment.

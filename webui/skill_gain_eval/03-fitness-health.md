# Product design review: physical fitness and health

Method: product designer (area review). Based on reading the code only. The app was not run.
Paths below start at `webui/src/features/` unless they say otherwise.

## 1. Summary

**Verdict: the app can help a person look after a body they already train. It cannot yet teach them to get fit or healthy.**

The safety thinking is careful: rest days, pain checks, honest limits on what AI and photos can judge. There is also a good food diary and a solo boxing coach.

**Biggest gap: there is no health or fitness journey.** A beginner cannot say "I want to get stronger, sleep better and eat well", find a starting level, get a weekly plan, and see progress in one place. The pieces sit in My Path, Practice, Tools and Tasks, and mostly do not talk to each other. Strength, stamina and flexibility have no beginner programme. Hygiene is absent.

Scores out of 10: strength 3, stamina 3, flexibility 2, sleep 3, nutrition 5, hygiene 1.

## 2. Who the user is and what they need (assumed)

- An ordinary person, maybe a teenager, student or desk worker, training at home with no coach.
- The job: "Tell me what to do today, safely, and show me I am getting better."
- Best moment today: saying "I slept badly and I am sore" and being told to go easier.
- Worst moment: opening the app to "get fit" and finding no door with that name. The nearest are "Boxing Coach" (under Practice) and "Food Diary" (under Tools, Lifestyle, `tools/lib/tools-sections.ts:42`).

What exists, in short:
- **Body and recovery** (My Path): daily sleep, energy, soreness, stress, training minutes, effort, pain.
- **Today's Training** (My Path, sport type): warm up, train, cool down.
- **Scoreboard**: your own numbers over time.
- **Boxing Coach, Practice Log and Timer, Visual Feedback, Daily Task** (Practice).
- **Food Diary, Ingredients, Nutrition and Recipe tools** (Tools).
- **Habits and Reminders** (Tasks and Tools).

## 3. Skill by skill

### Strength: 3/10

**What helps today**
- A sport path gives a session shaped as warm up, train, cool down, and says to stop a set when form breaks (`path/today/lib/content.ts:67`, `:78`).
- Pain means rest; poor sleep or high soreness means an easier day (`path/lib/readiness.ts:9-20`).
- The Scoreboard can track a lifted weight or any custom number (`path/scores/lib/values.ts:107`).
- The practice log and weekly load show effort and warn about sudden jumps (`path/recovery/lib/recovery.ts:106`, `practice/practice-log/lib/insights.ts:85`).

**Where it falls short**
- "Do your planned sets" assumes a plan that the app never gives. I found no exercises, sets, reps or progression for squats, push-ups and the like. A search found only a "100 push-ups" counter example.
- No starting test, so the app does not know if you can do 2 push-ups or 40.
- The ready-made sport stages are about competing (local to national level), not about getting generally stronger (`path/map/lib/templates.ts:57`).
- No pictures or video showing how to do a movement.

**How to make it better**
- Add a bodyweight strength ladder (push, pull, squat, hinge, core) with a 5 minute self-test to place the user.
- Move up a step only after a self-check, the same way Boxing Coach unlocks techniques.
- Record sets and reps in two taps.

### Stamina: 3/10

**What helps today**
- The Scoreboard tracks race times, lower being better (`path/scores/lib/values.ts:107`).
- Weekly load is minutes times effort, compared only with your own past weeks (`path/recovery/lib/recovery.ts`, `components/Overview.tsx`). This is a sound, simple idea.
- Boxing rounds with work and rest give some conditioning (`practice/martial-arts/components/SessionPlanView.tsx:43`).

**Where it falls short**
- No walking or running plan, no beginner ramp, no weekly activity goal.
- No starting test such as "how long can you walk briskly before you need to stop".
- Everything is typed by hand. I found no step, watch or heart-rate import.
- The boxing session lists round and rest seconds but has no timer on that screen. A timer exists only in the Practice Log (`practice/practice-log/components/TimerPanel.tsx`).

**How to make it better**
- Offer a walk-to-run plan of about 8 weeks, with a repeatable monthly test.
- Show minutes moved this week against a gentle target (common adult guidance is about 150 moderate minutes a week).
- Put a round and interval timer with sound inside the session.

### Flexibility: 2/10

**What helps today**
- Boxing sessions include warm-up and cool-down stretches, adjusted for a sore area (`practice/martial-arts/lib/plan.ts:118-133`).
- A one-tap reminder "Stretch, every 45 minutes on workdays" (`tools/reminders/components/RemindersPage.tsx:22`).

**Where it falls short**
- No mobility or stretching routine of its own.
- No way to know your starting range, such as how far you can reach toward your toes.
- Progress is invisible. The Scoreboard could hold it, but no sport starter suggests it.

**How to make it better**
- Add 5, 10 and 15 minute mobility routines with hold timers.
- Add three home checks (toe reach, shoulder reach, deep squat hold) saved to the Scoreboard and repeated monthly.

### Sleep: 3/10

**What helps today**
- A quick daily log, about 20 seconds, with sleep hours (`path/recovery/components/LogForm.tsx`).
- Under 6 hours changes today's advice and shortens training (`path/recovery/lib/recovery.ts:68`, `path/today/lib/plan.ts:34`).
- A 7 day view, export, delete, and advice to see a professional when tiredness lasts (`recovery.ts:116`).
- The data is not sent to an AI (`path/recovery/actions.ts:1`).

**Where it falls short**
- Sleep is only a number. No bedtime, wake time, quality, or sleep goal.
- Nothing teaches how to sleep better: no wind-down routine, no habits for caffeine, screens or regular times.
- Only under 6 hours is flagged. Six and a half hours every night looks "normal", though common guidance is 7 or more for adults and 8 to 10 for teenagers.
- No sleep trend or weekly average. The week view lists days one by one.
- It is placed under My Path and catalogued as "Education, career, goal" (`pages/data/pages.ts:939`), so someone who only wants to sleep better is unlikely to find it.

**How to make it better**
- Add bedtime and wake time, work out the hours, and show a 4 week chart of regularity.
- Let the user pick a target bedtime with a wind-down checklist and reminder.
- Offer one small experiment a week ("no phone in bed for 5 nights") and show what changed.

### Nutrition: 5/10

**What helps today**
- The Food Diary takes a photo, label or typed text, lets you correct the estimate before saving, and marks it "AI estimate" or "From label".
- A clear consent notice and honest accuracy limits (`tools/food-diary/components/ConsentNotice.tsx`).
- Daily calories, protein, carbs, fat, fibre, sodium, vitamins, low-nutrient list and a history chart. A calorie target is optional, and going over is worded kindly (`components/DaySummary.tsx:49`).
- Ingredients, Nutrition and Recipe tools help when shopping and cooking.

**Where it falls short**
- It counts but does not teach. No simple goal like "a vegetable at two meals", no lesson on a balanced plate.
- No weekly feedback such as "fibre was low 5 days of 7, try these foods".
- Vitamin percentages use one adult reference for everyone, whatever their age (`lib/prompts.ts:17`).
- I found no link between the diary and the recipe or checker tools, so a recipe cannot be logged in one tap.
- No favourites or "same as yesterday" was found, so daily logging may get tiring. (I did not read the whole diary page.)
- The calorie target accepts as little as 500 a day, with no warning (`lib/records.ts:48-51`). That is a real risk for a teenager or someone with disordered eating.
- No water tracking here. It exists only as a habit or reminder elsewhere.

**How to make it better**
- Warn on very low targets and do not accept them without a clinician note.
- Add a "plate habits" mode with no calorie counting, as the default for beginners.
- Give a weekly summary with one or two food suggestions, linked to recipes.

### Hygiene: 1/10

**What helps today**
- A person can create their own habits ("brush teeth twice") and reminders.

**Where it falls short**
- I searched for teeth, floss, handwashing, shower, skincare and grooming and found no hygiene content. Matches were unrelated (shopping word lists, product examples).
- The starter habits are water, reading and exercise only (`tools/daily-schedule/lib/starters.ts:5-7`).

**How to make it better**
- Add optional starter packs: teeth morning and night, handwashing, shower, clean clothes, dentist and eye checks.
- Add one short "why and how" line to each. Keep it opt-in and never shaming.

## 4. What to build next (ranked)

1. **A "Body" home with a short start check.** One page with sleep, movement, food and daily care, a 5 minute starting test, and one action for today. It reuses existing tools.
   - User benefit: "I know where I am and what to do." Effort: M. Impact: very high.
2. **Beginner programmes for strength, stamina and flexibility.** Levels with self-check unlocks and built-in timers, copying the Boxing Coach pattern.
   - User benefit: a real path from zero. Effort: L. Impact: very high.
3. **One log, not three.** A finished workout should fill recovery minutes, the practice log and the Scoreboard. Sleep and water should show on the main "Today" page, which has no body items now (`today/lib/today.ts:21`).
   - User benefit: less typing and a daily reason to return. Effort: M. Impact: high.
4. **Sleep coach.** Bedtime goal, wind-down routine, 4 week trend, weekly experiment.
   - Effort: S to M. Impact: high.
5. **Healthy basics habit packs** (hygiene, water, stretch, plate habits), each with a reminder.
   - Effort: S. Impact: medium.

## 5. Fix first

1. **Very low calorie targets are accepted silently** (`tools/food-diary/lib/records.ts:48-51`).
2. **Boxing Coach needs a "master subject"** before making a session (`practice/martial-arts/actions.ts:20`). Someone who only wants to move has to set up a study subject first. A finished session is logged under that subject's name, which may not be boxing (`actions.ts:104`).
3. **Possible wrong day in Recovery and Today's Training.** They take "today" from the server clock (`app/(authenticated)/path/recovery/page.tsx`, `path/today/actions.ts:41`, `:111`), while Food Diary and Boxing use the device day. If the server is in another time zone, a morning sleep entry could be blocked or saved to the wrong date. This is inferred from code and not tested.
4. **Reminders stop when the app is closed** (`tools/reminders/components/AlertStatus.tsx:46`). The app says so honestly, but bedtime and tooth reminders cannot be relied on. Offer a calendar file export or phone push.
5. **The activity log and XP view receive nothing.** I searched for `recordActivity`: only its definition (`activity-log/lib/store.ts:35`) and the README mention it. No workout, meal or sleep entry earns any progress there.

## 6. Bold ideas (untested)

- **"Body battery" morning card:** one tap on waking, then today's plan (train, stretch or rest) with a dinner suggestion.
- **Personal experiments:** "Does sleeping before 11 improve my push-ups?" answered from the user's own data, described as a pattern and not proof.
- **Film and compare:** record a squat beside a reference clip on the device, with a self-checklist and no upload.
- **Two-minute floor:** on a bad day, a two minute version still counts, so one miss does not end the habit.
- **Buddy challenge:** two friends share only "done today", never health details.

## 7. Open questions and not checked

Questions for the owner:
- Is this app meant to cover general health, or only training toward a career or sport goal?
- What ages use it? This changes calorie, sleep and safety rules.
- May the app add fixed, expert-reviewed exercise content, or must it stay AI-generated?

Not checked:
- No screens were viewed. Layout, phone use and accessibility are not assessed.
- AI output quality was not tested (path stages, boxing plans, food estimates, photo feedback). An AI-drafted sport path might include some of the missing strength or running work.
- Not read in full: Nutrition, Ingredients and Recipe screens, habit insight screens, Visual Feedback flow, Coach circle, and the Practice Log pages.
- Health guidance figures quoted here are general knowledge. Have a qualified person confirm them before building rules on them.
- Existing test files for these features were not run.

Which of the five items would you like built first?

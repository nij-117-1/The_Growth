# Inner-self skills: emotional intelligence, discipline, resilience

## 1. Summary

**Verdict:** the app has good single exercises and a solid habit tracker, but it does not yet grow a person in these skills. You can practise. You mostly cannot see where you started, what comes next, or whether you are getting better.

**Biggest gap:** nothing connects the inner-self work into one loop. Feelings check-ins, breathing, habits, stress logs and confidence tasks each live in their own place. None of them feeds a shared view of progress.

**Depth:** one area (inner self), evaluation and design only. This is from reading code. I did not run the app.

**Group scores out of 10**
- Emotional intelligence: 4
- Discipline: 5
- Resilience: 3

## 2. Who the user is and what they need

Assumed user: a student or working adult who wants to stay calmer, keep their word to themselves and get back up after a bad week. (Guess.)

- **Worst moment:** upset, behind, or just failed at something. They need one obvious thing to do in under two minutes.
- **Best moment:** noticing "I handled that better than last month". The app rarely shows this.
- **Fear:** being judged, being nagged, private feelings leaking. The app handles judgement and privacy wording well.

**Where these things live today**
- Mind Gym, then Feel: check-in, breathing, six writing exercises, conversation practice (`src/app/(authenticated)/gym/feel/page.tsx:11`).
- Tasks, then daily schedule: the habit tracker.
- My Path: real situations, body and recovery log.
- Practice: Confidence Builder, Executive EQ.
- Learning: motivational quote and reflection journal.

I found no link to Feel from the Today, My Path or dashboard feature code, so a person has to know to look inside Mind Gym. Search also lists it (`src/features/navigation/lib/nav-index.ts:148`).

## 3. Skill by skill

### 3.1 Self-awareness: 4/10

**Helps today**
- A one-minute check-in: feeling family, a more exact word, strength, what set it off, what you need (`src/features/gym/feel/components/CheckIn.tsx:88`). The word list is a real teaching aid (`src/features/gym/feel/types.ts:4`).
- History you can read and delete. It is not sent to AI.
- Reflection journal with three AI questions that you can answer (`src/features/learning/motivation/components/results/ReflectionResult.tsx:94`).

**Falls short**
- History is only a list of dated words (`CheckIn.tsx:148`). No patterns such as "anxious mostly on Sundays".
- Only the check-in page reads this data (`src/app/(authenticated)/gym/feel/check-in/page.tsx:11`). It appears in no progress view.
- No starting self-assessment for emotional skills. (The Mind Gym check-in under `gym/check` is built from memory, reasoning and speed parts.)
- Reflection answers stay in this browser only (`src/features/learning/motivation/hooks/useResultHistory.ts:3`). Changing phone loses them.

**Make it better**
- A "Patterns" panel, counted locally with no AI: top feelings, common triggers, needs, change in strength over weeks. Show it after about 10 entries.
- A weekly question: "What did you notice about yourself?"
- Save the journal to the account.

### 3.2 Managing feelings: 4/10

**Helps today**
- A 1 or 2 minute breathing timer that then offers reframing (`src/features/gym/feel/components/Breathing.tsx:29`).
- A Reframe exercise with honest coaching that rejects forced cheerfulness (`src/features/gym/feel/exercises.ts:19`).
- "Save only" keeps personal writing away from AI (`src/features/gym/components/ExerciseRunner.tsx:162`).
- A safety note appears on danger words.

**Falls short**
- One breathing rhythm and one technique. No grounding, urge surfing, or anger cool-down.
- Breathing is never recorded, and there is no "how do you feel now?" before and after. The person cannot learn what works for them.
- Saving a strong "Panicked" check-in offers no next step. It only says "Saved. Well done for noticing." (`CheckIn.tsx:54`).
- The danger check is English only and narrow (`src/features/gym/feel/lib/safety.ts:2`). It gives no helpline, only "local emergency services".

**Make it better**
- After a check-in, offer one matched action: angry gives a pause, afraid gives breathing, ashamed gives a kind reframe.
- Ask for strength before and after, then show "Breathing usually takes you from 4 to 2".
- Add a "I need help now" button on every Feel screen.

### 3.3 Empathy: 5/10

**Helps today**
- Perspective Switch and Listening Trainer, plus saying no, apologising and repairing after a row (`exercises.ts:38`, `:56`, `:74`).
- Conversation practice where the other person softens when heard and pushes back when blamed (`src/features/gym/feel/actions/talk.ts:59`), then feedback with a sentence to say.
- Situations such as breaking bad news or talking to a coach after a loss (`src/features/path/situations/scenarios.ts:30`, `:68`).

This is the strongest part of emotional intelligence here.

**Falls short**
- Only five starter prompts per exercise, with no easy-to-hard ladder.
- Everyday conversations are not stored (`talk.ts:1`), so no progress over time.
- No step into real life: nothing asks "did you try it, and what happened?"
- Executive EQ is about boardroom status and power, and its progress stays in the browser (`src/features/practice/executive-eq/components/pages/ExecutiveEqPage.tsx:73`). Calling it an empathy tool may mislead.

**Make it better**
- Three levels: notice the feeling, reflect it back, stay calm while blamed.
- After feedback, offer "Use this today", with a follow-up tomorrow.
- Optionally save only the feedback lines, not the chat.

### 3.4 Habits: 6/10

**Helps today**
- Daily, weekday or times-per-week habits, counted targets, one-tap examples (`src/features/tools/daily-schedule/lib/starters.ts:4`).
- Fill in the last six days, streaks, 30-day rate and a year view (`lib/metrics.ts:242`).
- Kind wording: "Fresh start" and no reproach (`components/HabitRow.tsx:116`).

**Falls short**
- A habit has a time but no cue ("after breakfast"), no smallest version and no reason why (`src/features/tools/daily-schedule/types.ts:9`).
- I found no reminders in the habit tracker. A separate Reminders tool exists and is not joined to it.
- No question on why a habit was missed, so no advice to shrink or move it.
- The person has to discover it under Tasks.

**Make it better**
- Add "After I..., I will...", a two-minute version that still counts, and "why this matters".
- After two misses, gently offer: make it smaller, change the time, or pause.
- One optional reminder per habit.

### 3.5 Patience: 2/10

**Helps today**
- "Patience" can be picked as a quote topic (`src/features/learning/motivation/lib/options.ts:18`). The breathing pause helps a little.

**Falls short**
- I searched for patience, urge and waiting and found no exercise on waiting, delaying a reaction or sitting with slow progress.

**Make it better**
- A "wait ten minutes" tool for an urge or an angry reply: park the message, breathe, come back, decide.
- A long-view line on progress screens: "Week 3 of a slow skill. Flat weeks are normal."
- Two offline drills: listen for two minutes without interrupting, and finish one slow task with no phone.

### 3.6 Consistency: 5/10

**Helps today**
- Habit streaks and calendar, Mind Gym "days practised this week" (`src/app/(authenticated)/gym/page.tsx:80`), a daily pick, and a three-question weekly review (`src/features/growth/components/WeeklyReviewForm.tsx:14`).

**Falls short**
- Several separate counts of "did I show up", and none is the whole truth. Emotion check-ins and breathing are not in the Mind Gym day count (`gym/page.tsx:78`).
- The activity log, meant to join them, is empty in practice. Nothing outside its own file and README calls `recordActivity` (`src/features/activity-log/lib/store.ts:35`).

**Make it better**
- Connect the log, then show one "days I showed up" calendar.
- Count days per week, not unbroken streaks, so one bad day does not erase effort.

### 3.7 Handling stress: 4/10

**Helps today**
- Breathing pause.
- Recovery log with stress, sleep and energy, advice to go lighter and care prompts (`src/features/path/recovery/lib/recovery.ts:15`, `:66`, `:130`). High stress shortens or eases the day's session (`src/features/path/today/lib/plan.ts:61`).
- Rehearsal of race-day nerves and oral exams (`scenarios.ts:48`, `:59`).

**Falls short**
- The stress score does not lead to any calming tool, and does not talk to Feel check-ins.
- No "what is causing this, and what can I control?" exercise.
- Recovery is framed around physical training, so an office worker may skip it. (Guess.)

**Make it better**
- A "Stressed now" flow: breathe, sort into "I can act" and "let go", pick one task, park the rest.
- When stress is 4 or 5, link straight to that flow.

### 3.8 Handling failure: 3/10

**Helps today**
- A reframe prompt about a mistake you keep replaying (`exercises.ts:28`).
- Weekly review asks "What got in the way?" and "One change".
- Confidence Builder is a real loop: small task, rating before, try it in life, rating after, reflection. It says trying counts even if the rating does not move (`src/features/practice/confidence-builder/components/ConfidenceBuilderPage.tsx:136`). This is the best model in the app for this group.
- The "talking to a coach after a loss" rehearsal, in the sport pack.

**Falls short**
- No guided "it went wrong" moment: what happened, what was mine, what was not, what next.
- Confidence Builder covers speaking, asking, sharing, deciding and small talk (`options.ts:22`), not bouncing back. A custom area is possible.
- A missed goal only suggests "set a new date or a smaller step" (`src/features/growth/lib/next-step.ts`, "goals" step).

**Make it better**
- A "Bounce back" card with those four questions and one retry task, using the Confidence Builder loop.
- A private "what I recovered from" list to read on a bad day.

### 3.9 Handling change: 2/10

**Helps today**
- Only the general tools: journal, reframe, and you can write a custom confidence area.

**Falls short**
- I searched for setback, resilience, coping and uncertainty and found no flow for a move, new job, loss or other life change. The words appear mainly as quote topics or in unrelated tools.

**Make it better**
- A 2 to 4 week "Something changed" path: name what ended and what stayed, list what you control, one small action a day, weekly look back.
- Say clearly when to talk to a person or a professional.

## 4. What to build next

1. **One calm front door: "How are you right now?"** Put it on the Today page. Feeling, then one matched two-minute action, then "better, same, worse". Benefit: help at the worst moment, and the person learns what works. Effort M. Impact high.
2. **Connect the activity log to check-ins, breathing, Feel exercises, habits and confidence tasks.** Benefit: one honest picture of showing up. Effort M. Impact high.
3. **Patterns and a starting point.** A short optional self-rating (notice, calm, listen, keep going, recover), repeated monthly, plus check-in patterns. Label it a self-rating, not a score of the person. Benefit: visible growth. Effort M. Impact high.
4. **Better habits:** cue, smallest version, why, optional reminder, kind help after misses. Benefit: more habits survive week two. Effort S to M. Impact medium to high.
5. **"Bounce back" and "Something changed" paths**, reusing the Confidence Builder loop. Benefit: fills the weakest area. Effort M. Impact high.

## 5. Fix first

- The activity log records nothing from the app (`activity-log/lib/store.ts:35`). Connect it or hide the page, since an empty log can look like "you did nothing".
- The safety note needs a real route to help, such as a helpline chosen by country, and more than English. Have the wording checked by someone qualified.
- Reflection answers and Executive EQ progress live only in one browser. Save them to the account or say so plainly on screen.
- Feel is hard to find. Add a link from Today.

## 6. Bold ideas (untested)

- **Letter from last month:** the person writes to their future self on a hard day; the app returns it when they feel the same way again.
- **Rehearse, do, return:** practise a hard talk, set the time, and the app asks afterwards how it really went. Over months this becomes a book of real courage.
- **Personal calm kit:** the app keeps only the actions that worked for this person and shows them first.
- **Buddy promise:** share one habit, not feelings, with a trusted person who can send one kind word.

None of these should use guilt, streak threats or urgent alerts.

## 7. Open questions and not checked

**Questions**
- Should emotional data ever go into shared progress views? I suggest counts only, never the text, and off by default.
- Who is the main user: students, professionals or athletes? It changes the wording of stress and recovery.
- Is the app meant for people under 18? If so, safety and privacy need more work.

**Not checked**
- Running app, phone layout, contrast, keyboard use.
- Quality of AI replies and feedback.
- Whether the built-in habit coach agent (`src/features/agent-builder/prebuilt/agents/productivity.ts:31`) closes some habit gaps in chat.
- Martial arts, debate, negotiation and daily-task tools in detail, which may add some discipline or composure practice.
- The `.env*` files (not opened).

# Safety life skills: self-defence, swimming, first aid

## Summary

**Verdict:** The app has one well-built piece, a solo Boxing Coach. It has almost nothing for staying safe, swimming or first aid.

**Biggest gap:** the app's AI is built on the idea that the learner always trains alone and should not be sent to a person. That can suit drawing or shadow boxing. It is dangerous for swimming, and wrong for CPR, choking and serious self-defence.

**Top recommendation:** before adding any content, add a "needs in-person training" rule that overrides the solo rule for water, first aid and contact skills.

Depth: evaluation and design only, from reading code. I did not run the app.

Paths below are under `webui/src/features/` unless stated.

## Who the user is and what they need

Assumption: an ordinary adult or teenager who wants to be able to protect themselves and help others. They may be a complete beginner, a non-swimmer, or nervous.

They need:
- To know where they stand, honestly.
- To know what can be learned from a screen and what cannot.
- A safe route to a real class, pool or course.
- Refreshers, because first aid knowledge fades.
- No false confidence. Feeling ready when you are not is the main risk here.

## Self-defence and fighting: 4 out of 10

By part: boxing basics 5, awareness and avoidance 1.

### What helps today
- A Boxing Coach with 17 techniques in 4 stages, each with cues, common mistakes, a solo drill and a pass test (`practice/martial-arts/lib/curriculum.ts`).
- Later techniques stay locked until earlier ones are passed (`practice/martial-arts/lib/progress.ts`).
- A session for today sized to the minutes you have. A fixed plan is used if the AI fails (`practice/martial-arts/lib/generate.ts`).
- A pain question before each session. Sharp pain stops training (`practice/martial-arts/lib/plan.ts:15`).
- Finished sessions go to the practice log automatically (`practice/martial-arts/actions.ts`). There is also a round timer with beeps and a photo stance check.
- It is honest that it cannot see you train (`practice/martial-arts/components/SafetyNote.tsx:25`).
- Some indirect help: an Observation Trainer using still pictures, and conversation practice such as "Say no kindly" and "Repair after a row" (`gym/feel/exercises.ts:74`, `:114`).

### Where it falls short
- **Boxing is not self-defence.** I found nothing on noticing trouble, avoiding it, leaving, calming someone down under threat, getting help, or what the law allows.
- The observation and conversation tools are not built for threats. The preset role plays I saw in `path/situations/scenarios.ts` are about work, study and sport.
- No starting check. Everyone begins at the stance, and there is no fitness or health question beyond today's pain.
- Feedback is self-marked. "I passed this" can be tapped on any unlocked technique without ever drilling it (`practice/martial-arts/components/TechniquePath.tsx:111`).
- Text only. I saw no pictures or video of any movement in the technique data (`practice/martial-arts/types.ts`), which is hard for a beginner.
- Blocks are practised with nothing coming at you. Timing, distance and fear are never trained, and the screen does not say so.
- The page never suggests a club. The AI is told not to (`practice/martial-arts/lib/generate.ts:18`).
- Only boxing. No escapes from grabs, no other art.
- Progress is a count of passes and drills. Nothing brings the learner back.

### How to make it better
- Add a short, plain statement: "This teaches boxing movement. It does not prepare you to defend yourself. For that, take an in-person class."
- Add an **Awareness and avoidance** track, safe to learn on screen: scene cards ("what do you notice, where is the exit, what would you do?"), a boundary voice drill, a personal safety plan, and a short local-law note checked by a qualified person.
- Make "leave and get help" the winning answer in every scenario.
- Send to in-person training for: grabs, holds, ground defence, any strikes against a person, sparring, and anything about weapons. The app should not teach these as solo drills.
- Add pictures or short checked video for each technique, and a "find a club" checklist (beginner class, safe sparring rules, safeguarding for under-18s).

## Swimming: 1 out of 10

### What helps today
- Only general tools. A user can create a "physical" subject such as Swimming and get milestones, a daily task and a practice log.
- I found no swimming content, water safety or drowning guidance anywhere in the source.

### Where it falls short
- For any physical subject the AI is told the learner "has no human coach, so do not tell them to get one" (`master-subject/lib/prompt.ts:23`). Milestones are told never to ask for a person to watch (`learning/milestones/lib/suggestions.ts:43`). Task of the Day is told never to tell the learner to find one (`practice/daily-task/lib/generate.ts:13`).
- It suggests filming yourself to check form. A lone non-swimmer in water could follow this.
- I found no rule that says never swim alone or swim only where there is a lifeguard.
- **Safety advice can be silently deleted.** For physical and mixed subjects, Task of the Day removes any line containing words like instructor, coach, trainer or partner (`practice/daily-task/lib/tasks.ts:135`, using the word filter at `practice/martial-arts/lib/plan.ts:234`). I ran that filter on sample sentences. "Only practise in the water with a qualified instructor present" was removed. "Never swim alone; swim where a lifeguard is on duty" was kept.
- No starting level (can you float, tread water, swim 25 metres), no path, no real feedback.

### How to make it better
- Detect water skills and show a fixed, non-AI safety card: never swim alone, use lifeguarded water, a non-swimmer learns only with a qualified instructor.
- Turn off the "no human coach" rule for water. Block AI-written in-water drills until the user confirms an instructor has cleared them.
- Start with a yes/no ability check that the learner does only with a lifeguard or instructor watching.
- What the app can safely do on dry land: water safety quizzes, rip current and cold water knowledge, "reach or throw, do not go in" rescue decisions, a lesson log with the instructor's notes, and breathing or kit checklists. No breath-holding challenges.
- Offer a milestone ladder that an instructor signs off.

## First aid (CPR, bleeding, burns, choking): 1 out of 10

By part: CPR 1, bleeding 1, burns 1, choking 1.

### What helps today
- General study tools could quiz a user on first aid: MCQ generator, a question bank with review of what is due, mnemonics, and Story Sayer (`learning/lib/memory-helper-tools.ts`).
- Language practice has an "Emergencies" place: ask for help and say what happened (`linguistic/shared/places.ts`).
- A volunteering idea mentions helping at a first aid event, "within what you are trained to do" (`path/known/lib/ladders.ts:17`).
- Some conversation tools tell the user to call emergency services if someone is in danger (`gym/feel/components/SafetyNote.tsx:5`).

### Where it falls short
- No first aid lessons, no emergency steps, no course prompt, no certificate or renewal reminder.
- Anything a user generates comes from the AI with no checked source. A wrong CPR or choking answer could be memorised and repeated.
- If the subject is "knowledge", there is no physical safety guidance at all (`master-subject/lib/prompt.ts`).
- Quiz results can look like competence. Nothing says that hands-on practice is required.

### How to make it better
- Add a short **First Aid** area written from a named official source (a national resuscitation council, Red Cross or Red Crescent, St John Ambulance) and reviewed by a qualified instructor. No AI-written steps. Show source, country and review date.
- Put the local emergency number and "call first, the call handler will guide you" at the top of every page. Make these pages work offline.
- One card each for CPR with a defibrillator, severe bleeding, burns, and choking, with separate adult, child and baby guidance where the source gives it.
- Practice on screen: "what do you do first?" scenes, ordering steps, and a beat to learn the compression rhythm on a cushion. Never practise compressions, abdominal thrusts or back blows on a real person. A tourniquet and wound packing belong in a course.
- **Say clearly: take an in-person course with a manikin.** The app cannot judge depth, force or hand position, so it must never mark anyone as "certified" or "ready".
- Track three separate things: knowledge refreshed, course attended (date entered by the user), certificate expiry.

## What to build next

1. **Safety override for high-risk skills.** One shared rule for water, first aid and contact skills: may and should name a qualified instructor, never suggest solo practice where it can kill or injure, and never delete those lines. Benefit: removes the worst harm. Effort S to M. Impact very high.
2. **First Aid area with checked, fixed content.** Benefit: skills that can save a life, with honest limits. Effort M, plus an outside reviewer. Impact very high.
3. **"Get trained in person" step.** A card per skill: why, what a good course covers, course booked, done, renewal date. Benefit: turns reading into real ability. Effort S. Impact high.
4. **Awareness and avoidance track.** Scenes, boundary voice practice, safety plan. Benefit: the most useful part of self-defence, for any body or fitness level. Effort M. Impact high.
5. **Boxing Coach upgrades.** Health questions, pictures or video, honest scope line, and a pass that needs some drilling first. Effort M. Impact medium.

Effort: S is small, M is medium, L is large.

## Fix first

1. **The word filter removes good safety advice** (`practice/martial-arts/lib/plan.ts:234`, reused at `practice/daily-task/lib/tasks.ts:135`). Keep any sentence that sends someone to qualified supervision for safety.
2. **The "no human coach" instruction applies to every physical skill** (`master-subject/lib/prompt.ts:23`). Add exceptions for water and contact risk.
3. **Mild pain handling has no red flags.** "Chest" counts as ordinary trunk pain (`practice/martial-arts/lib/plan.ts:80`), so someone who has drilled footwork before can be given it. Head or neck pain only removes defence, so punches stay (`:84`). Chest pain, dizziness, fainting, breathlessness or a recent head knock should stop the session and say to get medical help. This comes from reading the code; I did not run these cases.
4. **The safety note disappears for good** after one tap (`practice/martial-arts/components/SafetyNote.tsx:7`). Keep a small permanent line.

## Bold ideas (untested)

- **"Could you help today?"** A one-minute surprise scene every few weeks that checks what you still remember, with no score shaming.
- **Household safety drill.** A family plan: who calls, where the first aid kit is, where the nearest defibrillator is, who can swim.
- **Instructor sign-off.** A real instructor confirms a milestone with a one-time code, so "trained" means something.
- **Walk-home rehearsal.** Plan a route, spot risk points and safe places. Keep it on the device and collect no location history.

## Open questions and not checked

Questions for the owner:
- Is the "no human coach" idea a firm product rule? I recommend an exception for these three skills.
- Who can review first aid and water safety text, and for which countries?
- Do you expect users under 18? It changes the consent and safety wording.

Not checked:
- I did not run the app, so layout, accessibility and real AI answers are unseen. What the AI actually writes for a Swimming subject is unknown.
- I did not run the existing tests.
- I did not check every tool, the chat agents beyond the Skill Coach instructions, or content users or admins store as data.
- Medical and water safety advice here is general knowledge, not checked against current guidance. A qualified person must confirm it before publishing.
- The activity log records nothing yet: I found `recordActivity` defined at `activity-log/lib/store.ts:35` with no callers, so it gives no safety-skill progress.
- Screens are not designed in detail. Choose which items to build first.

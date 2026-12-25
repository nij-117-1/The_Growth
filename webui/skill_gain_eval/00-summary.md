# Can "The Growth" help a person gain life skills?

Based on nine product-design reviews (files 01 to 09 in this folder). All come from reading the code. The app was not run, and no real users were asked.

## Verdict

The app is a strong practice box, but not yet a growth system. It has many good single exercises. It rarely takes a person from "where am I?" to "I can do this now".

## Scores (out of 10)

- **Mind:** logic and decisions 6, learning how to learn 6, creativity 6, maths 3
- **Communication:** second language 7, reading 5, writing 5, speaking 5, listening 4, public speaking 4, storytelling 3
- **Body and health:** nutrition 5, strength 3, stamina 3, sleep 3, flexibility 2, hygiene 1
- **Safety:** self-defence and fighting 4, swimming 1, first aid 1
- **Inner self:** discipline 5, emotional intelligence 4, resilience 3
- **People:** negotiation 6, family and friends 5, boundaries 5, conflict 5, leadership 3, trust 2, teamwork 2
- **Work and practical:** career 5, cooking 5, digital 3, travel and driving 3, money 2, home 2
- **Arts:** observation 7, ear 5, drawing 5, expression 5, rhythm 4, songmaking 4, instrument 3, singing 2

Each score is one reviewer's judgment. Compare them roughly, not to the point.

## Where the app falls short everywhere

1. **No starting check.** People do not learn their level.
2. **No beginner path.** Tools give practice but seldom a next step from zero.
3. **Progress is lost or scattered.** Music drills save nothing; some histories stay in one browser.
4. **The activity log is empty.** No app code calls `recordActivity` (checked). Quest view can never gain XP until apps are connected.
5. **Little real-life follow-up.** Few tools ask "did you try it, and how did it go?"
6. **Hard to find.** Related tools sit in different areas.

## Fix first (safety)

1. **"No human coach" rule.** The AI is told never to send a physical learner to a coach, with no exception for water or contact skills (`src/features/master-subject/lib/prompt.ts:24`, checked).
2. **Safety advice can be deleted.** A word filter removes lines that mention an instructor or trainer (`src/features/practice/martial-arts/lib/plan.ts:235`, used at `practice/daily-task/lib/tasks.ts:135`; see report 04).
3. **Calorie targets as low as 500** are accepted with no warning (`src/features/tools/food-diary/lib/records.ts:51`, checked).

## How to make it better

Build one shared engine once, then add skills as content. This is better than adding more separate tools.

1. **Safety override** for water, first aid and contact skills. Effort S to M.
2. **Save every result and connect it to the activity log.** Effort M. Makes progress and Quest view real.
3. **One "My Skills" page:** every life skill, your level, and one action today. Effort M.
4. **The skill ladder:** 2-minute start check, small steps, practice, "I did it for real", review. Effort L.
5. **Fill the empty skills** using the ladder: first aid and swimming (checked content, in-person training), money, home, hygiene. Effort M each.

## Suggested order

- **Phase 1:** the three safety fixes.
- **Phase 2:** connect the activity log, and save drill results.
- **Phase 3:** "My Skills" page and the ladder, tried first on **music** and **fitness**.
- **Phase 4:** add the remaining skills one at a time.

Music is a good first trial: ear and rhythm drills already exist, but they save nothing and lead nowhere.

## Reports

- `01-mind.md`
- `02-communication.md`
- `03-fitness-health.md`
- `04-safety-skills.md`
- `05-inner-self.md`
- `06-people.md`
- `07-money-career.md`
- `08-practical-life.md`
- `09-arts-music.md`

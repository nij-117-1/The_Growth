# Product design review: practical life skills in The Growth

Skills covered: digital skills, cooking, home care and repairs, travel and driving.
Depth: one area, evaluation and design only. Based on reading the code. The app was not run.

## Summary

The app has some good single tools for practical life, but it does not yet take anyone from beginner to able.
Cooking is the best served: there is a recipe finder, food tools and a cooking practice exercise with feedback.
Home care and driving are close to absent.

The biggest gap: **there are no real-world skill ladders.** Nothing says "here are the 20 things a person should be able to do, here is where you are, try this next, and show that you did it".
The pieces for that already exist in the app (stages with tick-offs, practice with AI feedback, photo upload, spaced review). They are not joined up for everyday skills.

Scores: digital skills 3, cooking 5, home 2, travel and driving 3 (all out of 10).

## Who the user is and what they need

This section is an assumption, not research.

- A young adult moving out, a parent, or an older person who feels behind with computers.
- The job: "I want to manage my own life without asking someone every time."
- Their hands are busy or dirty while practising, and they use a phone.
- They often do not know what they do not know. A blank box asking "what do you want to learn?" does not help them.
- Best moment today: photographing the fridge and getting a meal to make.
- Worst moment today: looking for "home repairs" or "online safety" and finding nowhere to go.

## Skill 1: Digital skills (computers, AI tools, online safety). Score 3/10

**What helps today**

- AI tools to try: chat, a prompt generator and refiner, and an AI detector, grouped under Tools (`src/features/tools/lib/tools-sections.ts:30-49`).
- Simulated Linux, Docker and Kubernetes practice where you type real commands (`src/features/practice/simulator/lib/environments.ts:25-75`). This is strong, but it is for IT work, not everyday computer use.
- The Reply helper is asked to warn when a message looks like a scam or asks for money or passwords (`src/features/linguistic/reply/lib/reply.ts:27`).
- "Get known" shows a plain online safety warning (`src/features/path/known/lib/ladders.ts:51-52`).
- Battleground has a "phishing and social engineering" scenario (`src/features/practice/battleground/lib/options.ts:19`).

**Where it falls short**

- I found no beginner path for everyday basics: files, email, settings, backups, updates.
- I found no practice in spotting scams. The warning and the scenario above are side features, and a nervous beginner would not find them.
- Using an AI tool is not the same as learning it. I found no lesson on writing a good request, checking an answer, or what not to paste in.
- No starting check.

**How to make it better**

- Add "Spot the scam": show a made-up email, text or web page; the person taps what looks wrong and says what they would do; then show every clue. Messages should be invented and reviewed, with no real brands or working links.
- Add a short "Stay safe" ladder: strong unique passwords, two-step sign-in, updates, backup, checking a link, what to do after a mistake. Each step ends with "I did this on my own phone". Never ask for the password itself.
- Add an "Ask AI well" exercise: write a request, see the answer, improve it, then find the planted error in an answer.

## Skill 2: Cooking (simple healthy meals). Score 5/10

**What helps today**

- "What Can I Cook?" takes a fridge photo or a list, plus skill level, time, servings and diet. It gives up to five recipes with steps and a short shopping list (`src/features/tools/recipe-finder/lib/prompts.ts:8-33`).
- It is careful about allergies and does not claim food is fresh or safe (`src/features/tools/recipe-finder/lib/prompts.ts:19-25`). Results can be copied or downloaded and regenerated.
- Ingredients Checker, nutrition checker and Food Diary help with the "healthy" part (`src/features/tools/lib/tools-sections.ts:48`).
- Mind Gym has a Cooking exercise: small tasks such as eggs two ways or rice without a recipe, a photo can be attached, and the AI coach looks at method, taste, texture and food safety (`src/features/gym/studio/exercises.ts:163-165`). Feedback gives a strength, one thing to improve and a next step (`src/features/gym/actions.ts:48-53`), and attempts are saved.
- The "Making" studio lists basics such as knife grip and balancing salt, acid and fat (`src/features/gym/studio/studios.ts:82-87`).

**Where it falls short**

- The recipe tool and the cooking exercise are in different areas (Tools and Mind Gym) and I found no link between them.
- Tools is not one of the main menu items; it sits under "More" (`src/features/navigation/lib/area-links.ts:49`).
- There are five starter tasks, with no order from easy to harder. The AI can make new ones, but that is not a path.
- No starting level. The recipe tool asks for skill level, but I saw nothing that learns it from what you cook.
- I found no "I cooked this", rating, or personal cookbook in the recipe results.
- Feedback comes from a photo and your description. The AI cannot taste or check that food is cooked through, and the screen should say so.
- The attempt record keeps the words, not the photo (`src/features/gym/actions.ts:64-80`), so you cannot see your dishes improve.
- No step-by-step cooking view with large text and timers for use at the stove.

**How to make it better**

- A "First 12 dishes" ladder, each teaching one technique: boil, fry, roast, simmer, season, store leftovers safely.
- An "I made it" button on each recipe: photo, how it tasted, what went wrong. It saves to a cookbook and counts towards the ladder.
- A cook mode: one step per screen, screen stays on, timer button.
- Show fixed, reviewed food safety rules (temperatures, raw meat, reheating) next to recipes, not only AI text.

## Skill 3: Home (cleaning, basic repairs). Score 2/10

**What helps today**

- Crafts and woodwork exercises build some hand skill and include safety advice for woodwork (`src/features/gym/studio/exercises.ts:166-174`).
- A person can make their own plan in the Learning roadmap by giving a current and target level (`src/features/learning/roadmap/lib/generate.ts:79`), or a general "My Path" (`src/features/path/map/lib/templates.ts:108-150`).
- Tasks, habits and reminders could hold a cleaning routine.

**Where it falls short**

- I searched for cleaning, repair, plumbing, household and chores and found no home care or repair content. Matches for "repair" were about fixing relationships or data.
- The general path is written for careers ("Talk to someone who works in the field", "Get a first job"). It makes little sense for unblocking a sink.
- No safety line between "do it yourself" and "call a professional".
- AI plans for repairs would have no checked warnings.

**How to make it better**

- A "Home basics" ladder: weekly clean, laundry labels, stains, find the water stop tap and fuse box, unblock a sink, fix a running toilet, hang a shelf.
- Each card: what you need, steps, how you know it worked, and a clear **stop and call a professional** box. Gas and mains wiring should be "call a professional" only.
- Proof by before-and-after photo, with the same coach used for cooking.
- A ready-made cleaning routine that can be added to reminders in one tap.

## Skill 4: Travel and driving. Score 3/10

**What helps today**

- Travel language practice is real: roleplay includes lost luggage, directions, hotel check-in and a repair shop (`src/features/linguistic/roleplay/lib/scenarios.ts:21-68`). Word and sentence tools also offer a travel context.
- For a driving theory test, the MCQ practice and memory review tools can be pointed at the topic.

**Where it falls short**

- I found no driving content at all, and no trip planning or travel safety content.
- AI-written road rules may be wrong or from another country. I saw no driving-specific check or official source.
- No record of supervised driving hours or skills practised.
- Travel here mostly means speaking a language, not managing a journey (documents, connections, budget, what to do when a flight is cancelled).

**How to make it better**

- A "Learner driver" ladder: skill checklist (mirrors, parking, roundabouts), an hours logbook that the supervising driver confirms, and a theory section that links to the official handbook for the chosen country.
- Lessons stay offline with a qualified person. The app must never be used while driving; say so plainly.
- A "Plan a first solo trip" ladder with a checklist and "something went wrong" roleplays, reusing the existing roleplay engine.

## The full loop at a glance

- **Find it:** weak. Practical skills are spread across Tools, Mind Gym and Linguistic, or missing.
- **Know your starting level:** missing for all four.
- **Path from beginner up:** missing for all four.
- **Real and offline practice:** partial for cooking and crafts.
- **Honest feedback:** partial (Mind Gym coach, AI only).
- **Progress over time:** partial (saved attempts); nothing shows "I can now do X".
- **Reason to come back:** weak; generic habits and reminders only.
- **Use in real life:** best in the recipe finder.

## What to build next

1. **"Life Skills" shelf with ready-made ladders.** One page with Cooking, Home, Digital safety, and Travel and driving. A 2-minute "which of these can you already do?" check sets the starting point. Ticks mean "I did it for real". Benefit: people find it and know what is next. Effort M (content needs careful writing and review). Impact high. This is a judgment call.
2. **"Try it, show it" on every ladder step.** Reuse the Mind Gym exercise, photo and coach, and keep a small photo in the record. Benefit: honest feedback and visible progress. Effort M. Impact high.
3. **Spot the scam practice.** Benefit: can protect money and accounts, especially for older or nervous users. Effort S to M. Impact high.
4. **Join up cooking.** Link the recipe finder to the cooking exercise, add "I made it", a cookbook and a cook mode. Benefit: a fun tool becomes real learning. Effort M. Impact medium to high.
5. **Safety boxes written by people.** Food safety, repair limits, road rules with the official source. Effort S. Impact high for trust. Do this together with item 1.

Deliberately leave out: live GPS or anything used while driving, gas or mains electrical how-tos, medical diet plans, and streak guilt.

## Fix first

- **Do not rely on the XP or activity log to reward these skills yet.** I searched `src` for `recordActivity`: it is defined (`src/features/activity-log/lib/store.ts:35`) and shown in the module README, but no app code calls it. The work is uncommitted and may still be in progress.
- Add a line to cooking photo feedback saying the AI cannot judge taste or whether food is safe to eat.
- Make the food and cooking tools reachable from the cooking practice, and the other way round.

## Bold ideas (all untested)

- **Fix-it camera:** photograph the leak or stain; the app says what it might be, how risky it is, and either teaches the fix or says call someone.
- **Moving-out mission:** a month of small real tasks that mixes all four skills.
- **Teach it back:** after mastering a step, show a family member and let them confirm it.
- **Scam drill:** with consent, an occasional surprise practice message inside the app only, never by real email or text.

## Open questions and not checked

- Who is the main user for these skills: young adults, parents, or older people?
- Which country's driving and safety rules should be used?
- Who will write and check the safety content?
- Are practical life skills in scope, or is the app mainly for study and careers? The paths for medicine and sport suggest the second.
- Not checked: the running app, phone and desktop layout, accessibility, the quality of real AI recipes and feedback, admin-added pages or saved user content, the full contents of the agent builder, and whether chat personas cover any of these skills.

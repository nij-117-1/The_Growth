# Money and career: how well does The Growth help?

## Summary

- **Money: 2 out of 10.** The app has almost nothing built for money. A person can ask the general AI tools about budgeting or tax, but there is no path, no starting check, no calculator and no practice.
- **Career: 5 out of 10.** Job-interview and negotiation practice are real strengths. The steps before an interview (choosing a skill people pay for, showing proof, writing a CV, finding and applying for work) are thin or missing.
- **Biggest gap:** nothing takes a person from "I want to earn and keep money" to a first real result. The good practice tools sit apart from each other and from the person's goal.

All findings come from reading the code. I did not run the app.

## Who the user is and what they need

These are assumptions, not research.

- **The new earner:** has a first salary, money runs out before the month ends, may have a card or loan debt, and finds tax forms frightening. Needs to see where money goes, make one small plan and keep it.
- **The job seeker:** a student or career changer. Needs to pick a skill, learn it, prove it, apply, pass interviews and ask for fair pay.
- **What both fear:** looking foolish, being given wrong advice, and sharing private figures.

Paths in this report are inside `webui/src/`.

## Money (budgeting, saving, investing, debt, tax): 2/10

### What helps today

- General study tools accept any topic, so a person could build a roadmap or ask the Adaptive Tutor about "paying off debt" (`features/learning/lib/learning-sections.ts`, `features/learning/lib/tutor-tools.ts`).
- My Path accepts any goal and can draft stages with web sources (`features/path/map/lib/draft.ts:31-65`). It tells the AI not to invent requirements.
- The Scoreboard takes a person's own number with a free-text unit, so "amount saved" or "debt left" could be tracked by hand (`features/path/scores/lib/values.ts`). It needs a path first (`app/(authenticated)/path/scores/page.tsx:44`).
- Tasks and habits could hold "note today's spending". This is my suggestion of a use. The app does not propose it.

### Where it falls short

- **Find it:** I searched `src` for budget, expense, loan, income, finance, invest, pension, insurance and related words. I found no money tool, section or template. "Money" appears only in passing, for example one "lend money to a relative" writing prompt (`features/gym/feel/exercises.ts:84`).
- **Starting level:** no money check of any kind.
- **Beginner path:** the field types are only medicine, sport and general (`features/path/types.ts:5`). The general starter stages are about jobs and qualifications (`features/path/map/lib/templates.ts:108`), so they read oddly for "get out of debt".
- **Real practice:** no budget to build, no payslip to read, no debt order to work out, no mock tax return.
- **Honest feedback:** AI explanations of tax or investing may be wrong or out of date. Web search is used by the path draft, resource suggestions, web search and the Researcher agent. I did not see it in the explainer or tutor. A search for "not financial advice" found nothing, while health tools do carry "not medical advice" notes.
- **Progress and return:** only what the person invents on the Scoreboard.
- **Real life:** no monthly money check, no reminder around pay day or tax deadlines unless the person creates it.
- **Competing goals:** only one path is active at a time (`features/path/lib/paths.ts:16-18`), so a money goal pushes a career goal aside.

### How to make it better

- Add a **Money** path pack with plain stages: see where it goes, small emergency fund, clear costly debt, understand payslip and tax, start investing.
- Add a short **starting check** (8 questions, no amounts needed).
- Add a **practice month**: an invented person with a salary, bills and surprises. The learner decides, the app does the sums in code, not by AI.
- Add a **private budget sheet** and simple calculators (compound growth, debt payoff order, loan cost). No bank connection, no account numbers.
- Every money answer should say "general information, check your country's official source", ask for the country, and link to sources. Do not recommend specific investments.
- Offline tasks: track three days of spending, find one bill to cancel, read one real payslip.

## Career (a skill people pay for, job readiness): 5/10

### What helps today

- **Interview Simulator** is the strongest piece. It takes a pasted job advert (`features/practice/interview/components/setup/SetupForm.tsx:94-98`), asks one question at a time, scores each answer, shows a better answer (`features/practice/interview/lib/prompts.ts:34-50`), supports voice, and saves up to 20 interviews per profile (`features/practice/interview/types/profile.ts:18`).
- **Negotiation Practice** covers salary and freelance rates (`features/practice/negotiation/lib/options.ts:25,31`), gives each side a walk-away point, reviews a draft before it is sent and gives a final score (`features/practice/negotiation/lib/prompts.ts`).
- **Real situations** includes a job interview and asking a mentor (`features/path/situations/scenarios.ts:94-130`).
- **Milestones and Portfolio** asks for observable level-ups with evidence (`features/learning/lib/milestones-tools.ts`). **Projects** suggests hands-on work (`features/learning/lib/projects-tools.ts`).
- **Get known** lists real work, offers next steps from "show two people" to "apply for an award", and drafts a bio using only facts the person wrote (`features/path/known/lib/ladders.ts:33`, `features/path/known/actions.ts`).
- **My Path** general stages include "talk to someone who works in the field" and "get a first job, placement or volunteer role" (`features/path/map/lib/templates.ts:108-135`). These push people into real life.
- Built-in Interview Coach and Sparring Partner chat agents (`features/agent-builder/prebuilt/agents/explore.ts:51-90`).

### Where it falls short

- **Choosing a skill:** nothing helps a person who does not know what to learn. There is no comparison of skills by demand, pay, time to learn or fit. The goal box assumes they already know (`features/goal/components/GoalSetup.tsx`).
- **Starting level:** no skills check against a target job.
- **CV and applications:** a search for CV, résumé, cover letter, job search and job application found nothing. No application tracker.
- **Scattered:** the path's daily session sends the person to interview practice only when a checkpoint mentions an interview (`features/path/today/lib/content.ts:119`). I found no similar link to negotiation. Portfolio, Get known and interview results do not add up to one "ready to apply" picture.
- **Progress is split:** negotiation history is stored inside each named session (`features/sessions/components/tool-sessions.tsx:6-10`, `features/practice/negotiation/components/pages/NegotiationPage.tsx:49,96`). From code reading, a new session starts with an empty count and average.
- **Honest feedback:** all scores come from AI. There is no real sample of work checked by a person for job readiness. Coach circle exists, but I did not check whether a coach can see interview or negotiation results.
- **Real life:** no prompt after a real interview to record what was asked and what happened.

### How to make it better

- **Skill chooser:** a few questions about interests, hours and money available, then three options with a one-week trial task each. Show sources for any demand or pay claim.
- **Job-ready checklist per target role:** paste an advert, get the skills it asks for, mark each as "can show", "learning" or "missing", and link each to the right tool.
- **CV from evidence:** build it from Get known entries and milestones, with the same "only your facts" rule.
- **Application tracker** with follow-up reminders and an after-interview note that feeds the next mock interview.
- Keep negotiation history per person, not per session.
- After practice, give one offline action: "ask one person in this job for 15 minutes".

## What to build next

1. **Job-ready board.** Benefit: one screen shows what is left before applying, with links to practice. Effort: M. Impact: high. Mostly joins tools that exist.
2. **Money starter pack** (path pack, starting check, offline weekly tasks, safety and country wording). Benefit: a beginner knows the first step and the next. Effort: M. Impact: high.
3. **CV and application tracker** from Get known and milestones. Benefit: turns practice into real applications. Effort: M. Impact: high.
4. **Practice month and calculators.** Benefit: safe money decisions with correct sums. Effort: M. Impact: medium to high.
5. **Skill chooser with a one-week trial.** Benefit: helps people who are stuck before they start. Effort: M. Impact: medium.

## Fix first

- Make negotiation progress add up across sessions.
- Add a plain "general information, AI can be wrong" line wherever money, tax or legal topics are answered.
- Let a person keep a money goal and a career goal without one hiding the other.
- The Activity log is linked from My Growth (`features/growth/components/GrowthOverview.tsx:139`), but nothing calls `recordActivity` (`features/activity-log/lib/store.ts:35` is the only match). Career and money practice will not show there until tools are connected.

## Bold ideas (untested)

- **First paid piece:** a 30-day challenge to earn one small legal payment, with rate practice before asking. Needs age and safety rules.
- **Pay-day ritual:** a five-minute monthly check that the person completes offline and records as done, with no amounts stored.
- **Scam drill:** practise spotting fake job offers and investment pitches.
- **Interview echo:** after a real interview, the person types the questions remembered and the next mock is built around the weak ones.

## Open questions and not checked

- Which country or countries should money and tax guidance cover? Tax rules differ greatly.
- Are users adults? Money and work advice for under-18s needs extra care.
- Should the app store money figures at all? That raises privacy duties.
- Not checked: the running app, phone and desktop layouts, accessibility, and the quality of AI answers on money or interviews.
- Not checked: what admins may have added as custom pages or agents, stored user data, and whether every general AI tool shows its own "AI can be wrong" note.

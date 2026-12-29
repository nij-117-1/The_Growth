# Shared brief: how well does "The Growth" help a person gain life skills?

## Task
Evaluate the app (`/home/coder/test2/The_Growth/webui`, Next.js) for your assigned group of human life skills, using the product designer method. Answer three things for EACH skill in your group:
1. How does the app help a person gain it today?
2. Where does it fall short?
3. How can it be made better?

Read `/home/coder/test2/The_Growth/.opencode/skills/full-product-review/SKILL.md` and, as needed, the specialist SKILL.md files it names. Depth: one area, evaluation and design only.

## Judge skill gain, not tool count
For each skill check the full loop: find it, know your starting level, a path from beginner upward, real practice (including offline practice where a screen is not enough), honest feedback, progress over time, a reason to come back, and use in real life.

## Starting pointers (verify them yourself)
- Areas and navigation: `src/config/navigation-areas.ts`, `src/features/navigation/lib/area-links.ts`, `src/features/*/lib/*-sections.ts`
- Main areas: `src/features/{gym,path,learning,practice,linguistic,tools,goal,today,growth,activity-log}`
- The activity log and XP view (`src/features/activity-log`) appeared to have no app calling `recordActivity`. Check this before relying on it.

## Rules
- Read-only on the project. The ONLY file you may create or change is your own report in `webui/skill_gain_eval/`. The working tree has uncommitted work that must stay as it is.
- No git writes, installs, builds, dev servers, or load tests. Other agents work in parallel.
- Do not print values from `.env*`. Do not send project or personal information to outside services.
- Cite `path:line` for claims about the app. Label guesses. Say what you did not check.
- Before calling something missing, search for it.

## Report format
Plain language a non-technical owner can follow. No Markdown tables. About 120-250 lines.
1. Title and summary (verdict and biggest gap)
2. Who the user is and what they need
3. One section per skill: score out of 10, what helps today, where it falls short, how to make it better
4. What to build next: 3 to 5 ranked items with user benefit, effort S/M/L, impact
5. Fix first (broken or half-finished things)
6. Bold ideas (labelled untested)
7. Open questions and not checked

Scale: 9-10 the app can really take a beginner to competence, 7-8 strong with minor gaps, 5-6 useful practice but the loop is incomplete, 3-4 scattered tools, 1-2 almost nothing, 0 absent.

## Final reply
Only: report path, score per skill, and top 3 shortfalls, under 130 words.

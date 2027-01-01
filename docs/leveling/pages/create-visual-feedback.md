# Visual Feedback
Status: stays as is
Address: `/create/visual-feedback`
## Purpose
Open it to get fixes on a photo of your practice, then retake and compare.
## What is inside
- Your skills: latest rating, change and one-tap retake.
- Form: photo, skill, focus, level and rubric. "Get feedback".
- Result: what the AI sees, a rating of 1 to 5 per rule, strengths, two fixes, a drill and what a photo cannot tell.
- History and trend: critiques saved as text, only with an active skill. The photo is never stored.
## Design
One column on phones, camera first. Desktop as today.

```
Phone               Desktop
[Your skills]       [Your skills            ]
[Photo] [Form]      [Form]      | [Result   ]
[Get feedback]      [Trend]     | [History  ]
```

Shared blocks: Skill switch, Finish panel, Handoff.
Main button: "Get feedback".
Empty: a labelled example result.
Loading: "Judging your answer". The form stays filled.
Error: say the photo could not be judged and offer "Try again". With AI down: 20 XP now, bonus later. The photo is not kept, so it may need picking again.
Done: Finish panel with "Judged by AI", each rule and its reason, and "Judge again" once.
## Flow
1. Pick the level, take a photo and say what it shows.
2. Get feedback.
3. Read the fixes and drill.
4. Do the drill, then retake. Earlier fixes are checked.
## Connections
- Comes from: `/create/studio` art and music pages (`craft-studios.md`), figure timer, `/wellbeing/martial-arts` (`wellbeing-martial-arts.md`), the overview on `/growth` (`progress.md`), `/path` training links, skill boards and quests. A handoff passes `?topic=`, `?skill=`, `?sub=`.
- Goes to: the drill, then a retake here. Nothing else is required.
- Reads: saved critiques for the active skill.
- Writes: one entry per saved critique, `visual:<entry id>`, `measured`, judge `ai`. Code turns ratings into tried, partly or good; the AI writes no XP number. An unrelated photo gives 0 with the reason. Difficulty is the level set before sending. A learning note holds the first fix as weak point.
- Rating map: 4-5 met, 3 partly, 1-2 not met, and XP also without an active skill (suggested, not decided).
## Skill and modes
Skill switch and subskill. Whether it tests the subskill or only sets a theme is decided in `loop.ts` (S04D). No Practice/Test, so a result counts for a trial when no extra tries were used. Retake is a new task; "Judge again" is once.
## Build
W05 in `../STEPS.md`, needs S04A for the judge. Guide: `../changes/create.md`.
## Done when
- One critique gives one entry.
- No photo is stored.
- An unrelated photo gives 0 XP and a reason.
- Reasons are shown and "Judge again" works once.
- Old critiques still show.
## Discussion points
- Rating map above. Other option: a different split.
- XP without a skill: yes (suggested). Other option: none.
## Decisions

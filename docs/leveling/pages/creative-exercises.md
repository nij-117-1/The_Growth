# Creative exercises
Status: proposed merge G19
Address: `/create`
## Purpose
Open it to make something new: ideas, mixes and short creative tasks.
## What is inside
Tabs in `?tool=`.
- Exercises (old `/create`): cards for the Create exercises and the "Try it this week" list. Other exercises open `/gym/x/<id>`. Keeps saved attempts and tries.
- Idea Gym (old `/create/idea-gym`): pick a question, list ideas, choose the best. Optional timer, which is part of the exercise. Keeps rounds and the idea count.
- Idea Mixer (old `/create/mixer`): combine two unrelated words, spun, typed or from the AI. Keeps saved mixes.

Saving and AI feedback work as today.
## Design
Tabs page (`ToolTabsHub`). Exercises come first. "Try it this week" sits beside them on wide screens and below on phones.

```
Phone                  Desktop
[Exercises|Gym|Mixer]  [Exercises | Idea Gym | Idea Mixer]
 exercise cards         cards          | Try it this week
 try it this week
```

Shared blocks: Tabs page, Skill switch, Finish panel, Handoff.
Main button: pick an exercise, then save the work.
Empty: the try list offers example ideas to tap. No rounds yet shows only the setup.
Loading: name the step ("Getting a new question") and keep typed text.
Error: say what failed, that the text is safe, and "Try again".
Done: Finish panel after a save.
## Flow
1. Open and pick a tab or exercise.
2. Write ideas or the combination.
3. Save, with or without AI feedback.
4. See the Finish panel. Next step: "Test this idea this week" or another round.
## Connections
- Comes from: the menu and search, in General mode. A skill board, quest or Coach passes `?skill=` and `?sub=`. A handoff passes `?topic=`: it becomes the Idea Gym question, or the first Mixer word when the boxes are empty. A round in progress is never overwritten.
- Goes to: `/gym/x/<id>` for other exercises, with skill and subskill. `/gym/progress` ("My progress"). The try list on the Exercises tab.
- Reads: Create attempts, tries, rounds, active skill and subskill.
- Writes: a finished save is `gym:attempt:<id>`, area Craft, `session` (20). Saving again adds nothing. A reported try is `gym:try:<id>`, Craft, `self`. The idea count is a score for My progress, not a second entry. A learning note per finished practice.
- The 20 XP follows `../GAME_RULES.md` as read in `../changes/create.md` (today it is `self`, 5) (suggested, not decided).
## Skill and modes
Skill switch and subskill for AI questions, pairs and tasks, as a theme only. No stage moves. Built-in questions stay general. General mode sends no skill name. No Practice/Test. No hints.
## If the merge is rejected
`/create`, `/create/idea-gym` and `/create/mixer` stay separate pages. The hub cards keep linking to the other two. Each gets the switch, logging and Finish panel.
## Build
Step W05 in `../STEPS.md`, after S04 and S04D. Guide: `../changes/create.md`.
## Done when
- One finished exercise, round or mix gives one 20 XP entry.
- Saving it again adds nothing.
- Old attempts and mixes still show.
- Each tab opens from its direct address, and old addresses reach the right tab.
- General mode sends no skill name.
## Discussion points
- Finished exercise XP: `session` 20 now. Other option: keep `self` 5.
- `features/gym/actions.ts` and `/gym/x/[id]` have no owning card. Current suggestion: add to W05 (suggested, not decided).
## Decisions

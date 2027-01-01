# /wellbeing/martial-arts
Status: stays as is
Address: `/wellbeing/martial-arts`

## Purpose
Train basic boxing alone, safely: today's session and a technique path. Called Boxing Coach.

## What is inside
One page, no tabs: safety note, check-in with pain and red-flag stops, today's solo session, "I did it" with effort and feel, technique path with self-check passes.

## Design
```
Phone                 Desktop
[Safety note]         [Safety note                        ]
[Next step]           [Check-in, session   ] [Technique path]
[Today's session]     [Done / Finish panel ]
[Technique path]
```
- Blocks: Finish panel, calm look (no level-up flourish), Handoff.
- Main button: "I did it".
- Empty: no plan yet, with the check-in that makes one.
- Loading: the page's own loading view; names the step.
- Error: the page's own error view; says what is safe, retry. Typed input stays.
- Done: Finish panel in place of the done card, with one next step.
- A stop for sharp pain or a red flag blocks the session.

## Flow
1. Read the safety note. 2. Check in. 3. Do the session. 4. "I did it". 5. Finish panel with one next step.

## Connections
- Comes from: the menu, `/create/daily-task` (`quest-board.md`), skill boards (`skill-record.md`).
- Goes to today: `/organise/practice-log` (`skill-record.md`) and `/create/visual-feedback` (`create-visual-feedback.md`). The Finish panel keeps one next step. No topic is passed.
- Reads: saved plans and progress.
- Writes: `boxing:<planId>`, area Body and safety, with planned minutes. Today proof self; to become session, flat 20. For a boxing skill it also adds a practice log session with no second XP entry. A learning note from the techniques drilled, never pain or the free note.
- The page logs its own minutes, so it sends no time beat.

## Skill and modes
No skill switch: physical practice, and limits apply. No Practice/Test. A self-check pass gives no XP. No quest pushes training on a pain day.

## Build
Step W08. Guide: `../changes/daily.md`.

## Done when
- "I did it" pressed twice gives one entry of 20 XP with minutes.
- Time is counted once.
- Sharp pain still blocks a session.
- Old plans and progress open.

## Discussion points
- XP: proposal, flat 20 as exercise, changed in W08 (suggested, not decided). Other: S02 changes it earlier, or it stays a tick.
- Next step: proposal, one link. Other: keep both the log and feedback links.

## Decisions

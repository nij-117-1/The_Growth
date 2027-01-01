# /communicate/debate
Status: stays as is
Address: `/communicate/debate`

## Purpose
Argue a side against an AI debater and get a judge's verdict.

## What is inside
One app, no tabs or cards added. Stages: set up, the debate, the verdict. It keeps topics, sides, saved sessions, the record, coaching on a sent statement, and the 0 to 10 score per side.

## Design
```
Phone                  Desktop
[Skill switch]         [Skill switch]
[Topic, side]          [Board: turns            ] [Side, record]
[Turns]                [Verdict + Finish panel  ]
[Verdict]
[Finish panel]
```
- Blocks: Skill switch, Finish panel, Handoff.
- Main button: start, then send your statement, then the verdict.
- Empty: no sessions yet, with the set-up form.
- Loading: names the step ("Judging your answer"). Typed text stays.
- Error: says what is safe, "Try again". AI down: +20 now, bonus added when judging works.
- Done: Finish panel under the verdict, "Judged by AI", each rule with reason and quote, "Judge again" once.

## Flow
1. Set topic and side. 2. Debate. 3. Ask for the verdict. 4. Finish panel.
Next step: a new debate on the same topic from the other side.

## Connections
- Comes from: the menu (General mode). `/dashboard` (`quest-board.md`) and skill boards (`skill-record.md`) with skill and subskill. Chat agents (`agents-and-chat.md`).
- Goes to: `/communicate/debate` again with topic, skill, subskill. `/dashboard`.
- Reads: saved sessions, active skill.
- Writes: on the verdict, `practice:debate:<debate id>`, measured, area People, once per debate. Today nothing reaches the log. A learning note with topic and at most one weak point.
- XP comes from the judge's rules, never from who won or the side scores.
- Only statements the person typed are judged. A debate with none of their own is not a real attempt.

## Skill and modes
- Skill switch "For <skill> | General" with subskill. Starts in Skill mode only when opened with a skill.
- The whole debate keeps its starting mode: topic, debaters, turns and judge.
- For a speaking skill a debate tests "answering objections". For other skills it is a theme and moves no stage.
- No Practice/Test switch. It cannot be timed sensibly.
- Coaching on a statement already sent is free.
- Difficulty: Normal, the app has no setting (suggested, not decided).

## Build
Steps S04C (switch), S04D (subskill), W03 (log and panel). Guide: `../changes/communicate.md`.

## Done when
- One judged debate gives one entry. Judging twice keeps the better result.
- A General mode debate sends no skill name.
- A debate made only of app-written turns gives 0 XP with the reason.
- Old sessions open.

## Discussion points
- Difficulty: proposal, count as Normal. Other: add a difficulty setting before the debate.
- XP and winning: proposal, grade only the person's rules. Other: count the side score.

## Decisions

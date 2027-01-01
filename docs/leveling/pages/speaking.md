# Speaking
Status: proposed merge G14
Address: `/communicate/extempore`

## Purpose
Speak or write, then learn what to cut.

## What is inside
Choose first. Three cards. `?tool=` opens one directly.
- Extempore (`/communicate/extempore`): get or type a topic, record a talk, listen, rate yourself, ask for an AI rating. The "My stories" tab stays.
- Say It Straight (`/communicate/clarity-trainer`): a work situation, your answer, a score and what to cut, a tightened version or model answer.
- Joke Coach (`/communicate/joke-coach`): tabs "Work on a joke", "Practice" and "Saved".

## Design
```
Phone               Desktop
[Title]             [Title]
[Extempore]         [Extempore] [Say It Straight] [Joke Coach]
[Say It Straight]   Inside: task and answer, then report
[Joke Coach]        and Finish panel in one column
```
- Blocks: Choose-first page, Skill switch, Help buttons, Finish panel, Handoff.
- Main button: a card, then "Record", "Check answer" or the drill's send button.
- Empty: no takes, stories or jokes yet, with the button that makes the first.
- Loading: "Judging your answer". Typed text and recordings stay.
- Error: says what is safe, "Try again". AI down: +20 now, bonus later, answer kept.
- Done: Finish panel under the report, "Judged by AI" with "Judge again" once where judged. It never interrupts recording or playback.

## Flow
1. Pick a card. 2. Get the topic or situation. 3. Speak or write. 4. Review. 5. Finish panel.
Next step: Extempore, one more take on the same topic. Say It Straight, a harder scenario (quiet link: Extempore). Joke Coach, "Next drill".

## Connections
- Comes from: `/dashboard` (`quest-board.md`) with skill and subskill. `/work/career` (`career.md`) with topic, to Extempore. Skill boards (`skill-record.md`, Communication pack).
- Goes to: `/dashboard` and the next step above. Say It Straight to Extempore with topic, skill, subskill.
- Reads: saved stories, jokes, takes, active skill.
- Writes: area People for new entries (today `craft`).
- Extempore: `practice:extempore:<take id>`, session, when recording stops. A told story: `practice:story-told:<id>`, self. Self-ratings give no XP.
- Say It Straight: one measured entry per scenario, judged by AI, best try counts.
- Joke Coach: one entry per drill, measured, best try counts. Saving or reviewing a joke logs nothing (review: suggested, not decided).
- Each finished practice writes a learning note.

## Skill and modes
- Skill switch and subskill: all three. In Extempore and Joke Coach it picks the topic or theme.
- No Practice/Test. Extempore's speaking timer is part of the exercise. Say It Straight without it is suggested, not decided.
- Say It Straight: "Try again (fewer XP)", "Show the answer". Joke Coach: "Try again (fewer XP)".
- Difficulty: Say It Straight easy, medium, hard, advanced map to Easy to Expert. Joke Coach drills count as Normal (suggested, not decided).
- Extempore stays flat 20 (suggested, not decided).

## If the merge is rejected
Extempore, Say It Straight and Joke Coach keep their own pages, each with the same log, switch and Finish panel. Say It Straight still offers Extempore as the quiet next step.

## Build
Step S04A (Say It Straight is the judge pilot), S04C, S04D, then W03. Guide: `../changes/communicate.md`.

## Done when
- One take gives one entry in People, also when rated twice.
- Two tries on one scenario give one entry with the better result and one help counted.
- A joke drill gives one entry. Saving or reviewing a joke gives none.
- Old takes, stories and jokes open, and old addresses reach their card.

## Discussion points
- Joke Coach: proposal, a card in this group. Other: it stays alone (the merge is marked Unsure).
- Extempore XP: proposal, flat 20. Other: the AI judges the take.
- Say It Straight test mode: proposal, none. Other: a timed Test mode.

## Decisions

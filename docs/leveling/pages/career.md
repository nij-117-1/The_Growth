# Career
Status: proposed merge G28
Address: `/work/career`

## Purpose
Find the job, write the CV, practise the interview, build a reputation.

## What is inside
Tabs (`?tool=`). The first tab is the board.
- Board (`/work/career`): next step, jobs with their skills, applications by stage. A pasted advert can be read by AI and is not saved.
- CV (`/work/career/cv`): form from your own facts, live preview, copy and download. No AI. Keeps the unsaved-changes guard.
- Interview (`/work/interview`): setup, one AI question at a time with score and stronger answer, report. Reads `?application=`.
- Get known (`/path/known`): your real work for the active path, a next idea, a one-page profile. Nothing is published. Keeps its file and format.
Not in this merge: Choose a skill (`/work/career/choose`) belongs to G02, see `skill-record.md`.

## Design
```
Phone               Desktop
[Tabs, scrolling]   [Board] [CV] [Interview] [Get known]
[Next step]         [Next step, applications ] [Jobs,
[Applications]      [                        ]  links]
[Jobs, links]
```
- Blocks: Tabs page (`ToolTabsHub`, own `h1` above for four tabs). Interview also uses Skill switch, Help buttons, Finish panel, Handoff. Other tabs are tools with none.
- Main button: the board's next step, CV save, Interview start, Get known add work.
- Empty: no jobs or work yet, with the button to add. Get known without a path says "First, set where you want to go".
- Loading: names the step, typed input stays.
- Error: says what is safe ("has not been deleted"), retry or reload. A failed log write never makes a saved application look failed.
- Done: Interview shows the Finish panel above the report, "Judged by AI". Elsewhere "Saved."

## Flow
1. Open the board. 2. Add a job or application. 3. Practise its skills or interview. 4. Finish panel. Next step: "Practise my weak areas", else the next open quest.

## Connections
- Comes from: the menu, `/dashboard` (`quest-board.md`), skill boards (`skill-record.md`), `/path`, chat agents (`agents-and-chat.md`).
- Board goes to: `/communicate/real-situations` and `/communicate/negotiation` (`conversations.md`), `/communicate/extempore` (`speaking.md`), `/work/projects` (`work-projects.md`), Interview. Passes the job skill as topic. Never notes or company text.
- "Mock interview from these notes" opens Interview with `?application=` (an id), only when notes exist.
- Interview accepts `?topic=`, `?skill=`, `?sub=`.
- CV and Get known link to each other. Get known goes to `/path/map` (`goals.md`) and `/learn/milestones` (`skill-record.md`).
- Reads: career data (shared across skills), achieved milestones, path, active skill.
- Writes: `application:<id>`, self, Life and work, 5 XP, removed if moved back to saved. Interview: once per session id, with or without a profile, measured, judged by AI, plus a learning note with no answer or company text. CV and Get known write no XP.

## Skill and modes
- Interview: skill switch and subskill. In General mode no skill is sent.
- No Practice/Test for Interview (suggested, not decided).
- "Score again" on an edited answer is "Try again (fewer XP)".
- Difficulty comes from the setup level, fixed before question one (suggested, not decided).
- Other tabs: none, they are tools.

## If the merge is rejected
Four pages stay as they are. The board keeps linking Interview (`?application=`), CV links Get known, and Interview still gets its logging, switch and Finish panel.

## Build
Steps S04A to S04D, then W07 (merge, handoff, Interview). Redirects in S12. The Interview Coach exercise is S11A. Guide: `../changes/work-money.md`, `../changes/core.md`.

## Done when
- Each old address reaches its tab, and `?application=` survives.
- Saved CV and Get known data open unchanged.
- "Applied" logs once; back to "saved" removes it.
- A finished interview without a profile logs once; saving to a profile later adds nothing. With AI down it gives 20 XP and keeps the report.

## Discussion points
- Interview: proposal, a tab. Other: it is big enough to stay alone.
- If G02 is approved: proposal, a link to `/skills` replaces "Choose a skill" (suggested, not decided). Other: drop it.
- Starter pack has no Prove app: proposal, add MCQs (suggested, not decided). Other: count the Interview.
- Interview Coach chat and this Interview: proposal, separate work (suggested, not decided). Other: count once.

## Decisions

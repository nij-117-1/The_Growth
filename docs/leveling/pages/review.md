# Review
Status: proposed merge G24
Address: `/remember/memory-revision`

## Purpose
A person opens it to go over what is due before it is forgotten.

## What is inside
Tabs. Today the Memory pages already show tabs: Today, Question bank, Saved sets, Create mnemonics. The quiz sits under Today.
- Today (`/remember/memory-revision`): due sets and quiz questions, one main button. Saved sets (`/remember/memory-revision/sets`) and one set (`/remember/memory-revision/[id]`): recall, reveal, grade Again, Hard, Good or Easy.
- Create mnemonics (`/remember/memory-helper`): paste facts, get memory hooks and a retention plan, save the set.
- Question bank (`/remember/memory-questions`, one question at `[id]`): make, edit, filter by topic, start a quiz. `?topic=` fills the form.
- Memory Quiz (`/remember/memory-quiz`): due or early questions, recall, reveal, knew or missed.
All data is kept per skill.

## Design
Phone: one column, tabs two by two, grade bar pinned at the bottom. Desktop: two due lists side by side.
```
[ Today | Question bank | Saved sets | Create ]
┌ 12 due today                [ Start review ] ┐
└ 2 saved sets, 10 quiz questions.             ┘
 Sets due            Questions due by topic
```
Blocks: Tabs page, Finish panel, Handoff.
Main button: "Start review" or "Start quiz".
- Empty: "Nothing to remember yet", with create and add actions.
- Loading: name the step and keep typed input.
- Error: say what failed and what is safe, with "Try again".
- Done: "You’re caught up" with the next review time. After a round, one Finish panel.

## Flow
Open Today, start the due work, answer, see knew and missed, then the next set or the next open quest.

## Connections
- Comes from: `test.md` (`/test-yourself/mcq`) with missed questions, kept from the stored set, with topic and subskill.
- Comes from: `quest-board.md` (due reviews as the Duty quest), `learn-knowledge-map.md` (a point links to Memory Quiz).
- Goes to: `test.md` with `?topic=`, `?skill=`, `?sub=`. After adding questions, "Quiz this topic". After saving a set, open it for review.
- Reads: sets, questions, schedules. Writes: grades, log entries, learning notes (skill and topic, no typed recall text).
- Log: a set logs `learning:revision:<id>:<day>`, proof `self`. The quiz logs `learning:quiz:<attemptId>` per answer today. G24 asks for one entry per quiz day.

## Skill and modes
Data is per skill, so no switch on review screens. Create mnemonics gets the Skill switch when `loop.ts` lists it. Subskill is kept on a question or set. No Practice/Test. No hints.

## If the merge is rejected
Spaced Revision, Question Bank, Memory Quiz and Create mnemonics keep their pages and shared tabs. Mistakes still go to the Question Bank. Each still records and hands off.

## Build
`../STEPS.md`: S01A, S02 (repeat cap), S05, S12. Create mnemonics has no step yet. Guide: `../changes/remember-test.md`.

## Done when
- Sending the same mistakes twice adds them once, and they show as due.
- Screen and chat grading of one set on one day give one entry.
- Twenty quiz answers stop at the cap and the panel says why.
- Saving a set leads to review in one tap. Creating alone logs nothing.
- Old sets and question links open.

## Discussion points
- Early quiz practice gives no XP (suggested, not decided). Other: it counts.
- Self-graded recall is `self` (suggested, not decided). Other: `session`.
- Create mnemonics goes to step W06 (suggested, not decided). Other: S05.
- One entry per quiz day (G24) against today's entry per answer with the S02 cap.

## Decisions

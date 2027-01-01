# Test
Status: proposed merge G26
Address: `/test-yourself/mcq`, other tabs with `?tool=`

## Purpose
A person comes to prove what they know, or to practise the same kind of questions first.

## What is inside
Tabs, not "choose first". Five tabs, so use the scrolling tab bar with one `h1`, "Test". Tool ids are not defined yet.
- MCQs (`/test-yourself/mcq`): first tab. Topic, 1 to 10 questions, type, difficulty, "Preparing for", instructions, past questions. Keeps sets, drafts and answers per user and skill.
- Theoretical (`/test-yourself/theoretical`): open questions with focus and criteria, graded 0 to 10 or answered by the AI.
- Solve an MCQ (`/test-yourself/solve-mcq`): paste or photograph a question. Reasoning, then the option. Own guess optional.
- Expert Answer (`/test-yourself/expert-answer`): ask a hard question, read a model answer. Keeps history.
- Performance Grader (`/test-yourself/grader`): question plus own answer or photo. Feedback, score, a trail of tries.

## Design
Phone: setup first, one column. One question at a time. Options full width, 44px or more. Help buttons under the options. Step bar at the bottom.
Desktop: setup and result in the current page shell, question and options in one column.
```
[ MCQs | Theoretical | Solve | Expert | Grader ]
For Python | General (later)        [ Practice | Test ]
Part: [ Decorators ]   Topic: [........]
Last time: Normal, 8 of 10. Today: Hard.
Questions [3]  Difficulty [Hard]  > More options
[ Start practice ] or [ Start test ]
--- during a test ---
08:12 left · Question 3 of 10          [ Send answers ]
Question text
( A ) ...   ( B ) ...   ( C ) ...   ( D ) ...
```
Blocks: Practice/Test switch, Help buttons, Skill switch, Finish panel, Handoff, Test clock (see `../changes/DESIGN.md`).
Main button: "Start practice" or "Start test", then "Check answer" or "Send answers".
- Empty: no active skill shows only the topic box.
- Loading: "Making your questions". "Recording your result" with answers still visible.
- Error: "Your try was not used." On send: "Could not send. Your answers are kept." with "Send again". A failed log or stage save never loses the result.
- Done: score, then the Finish panel, then each question in `<details>`, wrong ones open.

## MCQs in detail (built first, step F3)
Before the set:
- Subskill choice above the topic box. Typing a topic still works.
- Suggested difficulty comes from the stage. The person can change it. An old draft must not override it silently.
- Beginner, intermediate, advanced, expert are Easy, Normal, Hard, Expert. It is fixed before the set is made.
- Practice is the first value of the switch. Test shows its limit before Start.
- Say that fewer than 3 questions do not move the stage.
- The server gives each set an id and checks that the subskill belongs to the skill.
Practice:
- No timer. One short hint per question, made with the question. Old sets have no hint button and still open.
- Keys A to D and arrows work, also after another try.
- A wrong pick marks only that pick: "Not yet.", "Try again (fewer XP)", "Show the answer".
- Until right or shown, hide the correct option, "Why" and "Ask AI again". Score and step chips reveal nothing.
- Tries, hint and shown are kept per question. "Reset answers" does not wipe them.
- Keep "How sure were you?" and the "sure and wrong" list.
- Copy and download with answers only after the set is finished.
Test:
- Rules and time per question: "Practice mode and Test mode" in `../GAME_RULES.md`.
- The browser gets questions and options only. No answer, explanation or hint until sent. The server grades and keeps the clock.
- Sticky clock. One calm notice at one minute. Time up sends once. Missing answers are wrong.
- No hints, no second try, no "Ask AI again". Answers can change until sent. A sent test refuses answers, also by direct call.
After:
- One log entry per set, key `practice:mcq:<setId>`, label `MCQ set`, no topic or question text. XP rules: "XP" in `../GAME_RULES.md`.
- "Reset answers", "Start over" and "Retry the ones you missed" become review: no XP, no stage.
- "New questions" is the way to earn again. A test low score needs one practice first.

## Flow
Choose part or topic, choose mode, answer, send or finish. See last time against this time, XP and why.
Next step: mistakes go to Review. No mistakes go to a Trial or a Project.

## Connections
- Comes from: `learn-a-topic.md` (`/learn/key-points`, `/learn/adaptive-tutor`, `/learn/course-builder`) with topic, skill, subskill.
- Comes from: `learn-knowledge-map.md`, `learn-roadmap.md`, `learn-reader.md` ("Test this", with topic).
- Comes from: `skill-record.md` (`/skills/<id>/subskills`, "Test" and "Practise") with skill and subskill; `quest-board.md` for the Proof quest.
- Goes to: `review.md` with missed questions in storage, never in the address. Then `/remember/memory-revision`.
- Goes to: `skill-record.md` for trials, `/work/projects` for a project.
- Inside: Solve and Expert Answer offer "Practise this topic" or "Test yourself" on the MCQs tab with a short `?topic=`.
- Reads: active skill, subskills and stage, saved sets, learning notes. Writes: sets, log entry, stage, learning note.

## Skill and modes
- MCQs: subskill yes (F3), Skill switch later (S04C, S04D), Practice/Test yes, hints in Practice only.
- Theoretical: Skill switch, subskill, Practice/Test (S04E). 5, 8, 12, 15 minutes. "basic" to "architectural" are the four difficulties. In Practice, "Answer with AI" before an own answer counts as shown. Practice results do not count for a trial.
- Grader: skill and subskill yes, no Practice/Test. AI judge, one entry per question, "Judge again" once. An empty answer gives 0 XP.
- Solve: none, the app does the solving, so no XP.
- Expert Answer: no XP, reading only.

## If the merge is rejected
Five pages stay at their addresses with the same features. MCQs still gets F3. Theoretical and Grader record and hand off on their own. Solve and Expert Answer link to MCQs.

## Build
`../STEPS.md`: F1, F2, F3, then S04, S04D, S04E, S05, S12. Guide: `../changes/remember-test.md`.

## Done when
- A reload keeps the time left. Time up sends once. Extra time works. Missing answers are wrong.
- The test response holds no answer key. A sent test cannot be answered again.
- A wrong pick in Practice shows the answer nowhere.
- A repeated save records once. Review gives no XP. Old saved sets open.
- A typed topic with no subskill earns XP and moves no stage.
- The owner has tried it and written answers in `../PROGRESS.md`.

## Discussion points
All proposals here are suggested, not decided.
- Start difficulty with no subskill: Normal. Other: Advanced, as the form does today.
- Skill for a typed topic: the active skill. Other: none. Area: the skill's main area, else Knowledge.
- "Generate more": a new set in Practice, not offered in a test. Other: extend the set.
- Unfinished practice set: not recorded. Other: record answered questions.
- A "real try": one submitted pick. "How sure" is asked before the reveal.
- "Show the answer" has no "(fewer XP)" on the button. Other: add it.
- Theoretical criteria are hidden in a test. Other: show them.
- Grader folder is added to S05, which does not own it now.
- How an address opens Test mode for a quest (S04E) is not defined.

## Decisions

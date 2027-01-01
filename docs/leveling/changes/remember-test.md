# Remember and Test yourself

- **Area:** memory apps and test apps.
- **Routes, Test yourself:** `/test-yourself/mcq`, `theoretical`, `solve-mcq`, `expert-answer`, `grader`, `mastery`, `scores`, `challenges`.
- **Routes, Remember:** `/remember/memory-revision`, `memory-revision/sets`, `memory-revision/[id]`, `memory-questions`, `memory-questions/[id]`, `memory-quiz`, `memory-helper`, `memory`, `memory/[exercise]`, `memory/palace`.

Paths below are under `webui/src/`. No merge in this area is approved today. The decisions for G01, G02, G24, G25 and G26 are empty. Keep all pages separate.

## Common changes

- Every app that finishes real work writes one log entry per completion and ends with the **Finish panel**.
- Every training app gets one next step through the **Handoff**. The address carries only `?topic=`, `?skill=` and `?sub=`.
- Today the Memory Quiz, Spaced Revision, Memory Drills, Mastery and Scoreboard write to the activity log. MCQs, Theoretical, Grader, Challenges and Create mnemonics do not.
- The Testing Portal, Grader and Mastery call the AI without the active skill. Challenges, question generation and mnemonics send it (`features/learning/lib/structured.ts`).
- `features/activity-log/lib/xp.ts` today gives `measured` 30, `session` 20, `self` 5 (at most 30 a day).
- Both layouts remount on a skill switch. Keep that. `app/(authenticated)/test-yourself/layout.tsx` also keeps 44px touch targets on tablets. Keep that too.

## /test-yourself/mcq — MCQ Generator (phase 1)

- Today: the person types a topic and picks 1 to 10 questions (3 at the start). Type, difficulty, "Preparing for", instructions and past questions sit under more options. The start values are `practical`, `advanced` and "Senior Backend Engineer Interview". The AI writes four options, the answer and an explanation.
- Today, answering: one question at a time, with a list view too. Keys A to D and the arrows work. A pick shows right or wrong, the correct letter and "Why" at once.
- Today, after answering: "How sure were you?", free "Try again", "Doubt the answer? Ask AI again". A finished set offers "Retry the ones you missed", "Start over" and "New set". "Generate more" adds questions to the set. The set can be copied or downloaded with answers.
- Today, storage: draft, set and answers are kept in a named session, per user and skill. No timer, no hints, no log. The finish exists only in the browser.
- Code:
  - `app/(authenticated)/test-yourself/mcq/page.tsx`
  - `features/practice/testing-portal/components/forms/McqForm.tsx` and `MoreOptions.tsx`
  - `components/quiz/McqQuiz.tsx`, `McqQuestionCard.tsx`, `StepNavigator.tsx`
  - `components/results/McqResult.tsx`
  - `actions/generateMcq.ts`, `lib/generation.ts`, `lib/quiz-progress.ts`, `lib/quiz-keys.ts`, `lib/options.ts`, `types/index.ts`
- Loop: Prove. Practice mode is practice of the same questions type.
- XP: one entry per finished set.
  - Proof `measured`, with `difficulty`, `result`, `hints`, `retries`, `shown` from F1.
  - Difficulty is fixed before the set is made: beginner is Easy, intermediate is Normal, advanced is Hard, expert is Expert. Free text counts as Normal.
  - 20 for the work plus the bonus from the XP table. A good result gives 25, 30, 45 or 60.
  - Per question: no help counts 1, one help counts half. More help, or answer shown, counts 0.
  - Suggested key `practice:mcq:<setId>`. Label `MCQ set`. No topic or question text in the log.
  - A set has no id today. The server must give it one.
- Skill: subskill choice yes (F3), for the active skill. Skill switch comes later (S04C, S04D). Practice/Test yes.
- Merge: G26, only if approved. It is the home.

### Change: before the set (F3)

- [ ] `McqForm.tsx`: a subskill choice above the topic box. Typing a topic still works. With no active skill, show only the topic box.
- [ ] `McqForm.tsx`: one line with the last result, such as "Decorators. Last time: Normal, 8 of 10, 12 December. Today: Hard."
- [ ] `McqForm.tsx`: fill in the suggested difficulty from the stage. The person can change it. Do not let an old saved draft silently override the suggestion.
- [ ] `McqForm.tsx`: the **Practice/Test switch**, Practice first. In Test mode show the time limit before starting.
- [ ] `generateMcq.ts` and `types/index.ts`: accept the subskill id and the mode. The server checks that the subskill belongs to the person's skill.
- [ ] `generateMcq.ts`: send the subskill name to the AI.
- [ ] Say that fewer than 3 questions will not move the stage.

### Change: Practice mode (F3)

- [ ] `lib/generation.ts` (`mcqOutput`, `MCQ_INSTRUCTIONS`) and `McqItemSchema`: one short hint per question, made with the question. Default empty, so old saved sets still open.
- [ ] `McqQuestionCard.tsx`: button **"Hint (fewer XP)"**. No button on old questions without a hint.
- [ ] `McqQuestionCard.tsx`: after a wrong pick, mark only that pick as wrong. Show **"Try again (fewer XP)"** and **"Show the answer"**.
- [ ] Until the answer is right or shown, hide all of these: the green tick, "correct answer: X", "Why", and "Ask AI again".
- [ ] Keys A to D must work again after "Try again".
- [ ] `lib/quiz-progress.ts`: keep per question the number of tries, hint used, answer shown. "Try again" must not erase this history.
- [ ] `McqQuiz.tsx`: score the set from help counts. Step chips and the live score must not reveal hidden answers.
- [ ] `McqResult.tsx`: offer copy and download with answers only after the set is finished. Today they give every answer at any time.
- [ ] Keep "How sure were you?" and the "sure and wrong" list.

### Change: review after finishing (F3)

- [ ] "Reset answers", "Start over" and "Retry the ones you missed" on a finished set become review. Label them as review. No XP, no stage.
- [ ] Before finishing, "Reset answers" must not wipe the help counts.
- [ ] "Generate more" makes new questions. Record them as their own set. See open questions.

### Change: Test mode (F3)

- [ ] New `features/system/test-mode/`: the server stores the set, the start time and the answers.
- [ ] The browser gets questions and options only. It gets no `correct_answer`, explanation or hint until the test is sent. Today all of them go to the browser.
- [ ] The server grades. It never trusts a score from the browser.
- [ ] No hints, no "Try again", no "Ask AI again", no copy of answers. Answers can change until the test is sent.
- [ ] Time per question: Easy 45 s, Normal 60, Hard 90, Expert 120. Keep these in one file.
- [ ] Settings: extra time 1.5 or 2 times. Those results count fully.
- [ ] Time left shown also in words. One calm notice at one minute, also for screen readers.
- [ ] Time up sends the answers once. Missing answers count as wrong.
- [ ] A reload keeps the time left. Leaving does not stop the clock.
- [ ] One try. A sent test refuses answers, also when the server is called directly.
- [ ] Every test has new questions. Send earlier questions as "past questions".
- [ ] After a result under 70%, the next test on that subskill opens after one finished practice on it.
- [ ] If the app or AI fails, the try is not used up.
- [ ] After a test, missed questions can be practised as review.

### Change: finishing (F3, then S04 and S05)

- [ ] One server action records the finished set once, moves the stage, and returns what to show. It checks its input.
- [ ] For practice too, the server needs the stored set to check the reported picks and help counts.
- [ ] A typed topic with no subskill earns XP and moves no stage.
- [ ] A failed log or stage save never loses the quiz result.
- [ ] F3 shows a simple result: last time against this time, XP and why, what to try next.
- [ ] S04 replaces it with the **Finish panel**.
- [ ] S05: accept `?topic=`. Send missed questions to the question bank, due now. Reuse the idea in `features/learning/memory-revision/lib/missed.ts`. Next step: mistakes go to Review, no mistakes go to a Trial or a Project.

- Design:
  - Blocks: **Practice/Test switch**, **Help buttons**, simple result then **Finish panel**, **Handoff**.
  - Phone: setup first, one column. In the quiz, one question at a time. Options full width, at least 44px. Help buttons sit under the options. The step bar stays at the bottom. The clock stays visible at the top and covers nothing.
  - Desktop: keep the setup and result layout of the page shell. Question and options in one column, step bar under the question, clock and score above it.
  - State is shown with words and icons, not colour only.
- Step: F3 (needs F1 and F2). Later S04, S04D, S05.
- Done when:
  - A wrong pick in Practice shows no correct answer anywhere on screen, including copy and download.
  - Tests: reload keeps the time left, time up sends once, extra time works, missing answers are wrong, a repeated save records once.
  - Tests: a sent test cannot be answered again, even by a direct call. Review gives no XP.
  - The test response sent to the browser holds no answer key.
  - An old saved set opens.
  - The owner has tried it and written the answers in `PROGRESS.md`.

## /test-yourself/theoretical — Theoretical Questions

- Today: AI writes open questions with focus and criteria. The person answers, gets a grade from 0 to 10 from the Grader, or asks for an expert answer. Nothing is logged.
- Code: `features/practice/testing-portal/components/forms/TheoreticalForm.tsx`, `components/results/TheoreticalResult.tsx` and `TheoreticalQuestionCard.tsx`, `actions/generateTheoretical.ts`, `features/practice/grader/actions/evaluate.ts`.
- Loop: Prove.
- XP: none today. Later one `measured` entry per finished set. The AI grades, the code picks the XP. A label such as `Question set`.
- Skill: skill switch and subskill yes. Practice/Test yes.
- Merge: G26, only if approved.
- Change:
  - [ ] Reuse the F3 test mode. Time per question: 5, 8, 12 and 15 minutes by difficulty.
  - [ ] Map `basic`, `intermediate`, `advanced`, `architectural` to the four stages.
  - [ ] Test mode: no "Answer with AI", grades only at the end. Do not show the criteria if they work as a hint. See open questions.
  - [ ] In Practice, "Answer with AI" before an own answer counts as the answer shown.
  - [ ] Mark practice results so they cannot count for a trial.
  - [ ] A finish action: record once, save a learning note, show the Finish panel, accept `?topic=`.
  - [ ] Add the subskill to generation.
- Design: **Practice/Test switch**, **Skill switch**, **Finish panel**. Phone: one question at a time, large text box, submit button in reach. Desktop: question above the answer, progress bar above both.
- Step: S04E for test mode, S04D for subskills, S05 for connecting.
- Done when: it passes the same timer tests as MCQs, and one finished set gives one log entry.

## /test-yourself/solve-mcq — Solve an MCQ

- Today: paste or photograph a question. The AI gives reasoning, then the right option. An optional own guess is compared.
- Code: `features/practice/testing-portal/components/forms/SolverForm.tsx`, `actions/solveMcq.ts`, `lib/parseMcq.ts`.
- Loop: none. It is a helper that gives answers.
- XP: none. The app does the solving, so there is no proof of work.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G26, only if approved.
- Change:
  - [ ] Add one quiet next step: "Practise this topic" to `/test-yourself/mcq?topic=`. Ask the person for the topic. Do not put the pasted question in the address.
- Design: one quiet **Handoff** link under the result, phone and desktop.
- Step: S05, if the owner counts it as a training app. Else no step yet.
- Done when: the link opens MCQs with the topic filled, and nothing is logged.

## /test-yourself/expert-answer — Expert Answer

- Today: ask a hard question and read a model answer, key concepts and follow-up questions. History is kept.
- Code: `features/practice/testing-portal/components/forms/AnswerForm.tsx`, `components/results/AnswerResult.tsx`, `actions/generateAnswer.ts`.
- Loop: Learn.
- XP: none. Reading gives 0.
- Skill: skill switch could apply later. No subskill proof. Practice/Test no.
- Merge: G26, only if approved.
- Change:
  - [ ] Add one next step: "Test yourself" with `?topic=`, using a short topic and not the full question.
  - [ ] Skill switch only if `loop.ts` lists it.
- Design: **Handoff** under the answer. Same place on phone and desktop.
- Step: S05, with the other test apps.
- Done when: the next step opens MCQs with the topic filled.

## /test-yourself/grader — Performance Grader

- Today: give a question, own answer or photo, goal and level. The AI writes analysis, strengths, weaknesses, a stronger answer, then a score from 0 to 10. A trail of tries is kept. Nothing is logged.
- Code: `features/practice/grader/components/pages/GraderWorkbench.tsx`, `components/results/GraderReport.tsx`, `actions/evaluate.ts`, `lib/schema.ts`, `lib/attempts.ts`.
- Loop: Prove.
- XP: none today. Later `measured`, judged by AI. Code turns the judge's rule results into tried, partly or good. The 0 to 10 score stays as feedback.
- Skill: skill switch yes, subskill yes. Practice/Test no: it grades an answer already written.
- Merge: G26, only if approved.
- Change:
  - [ ] Move the AI grading to the judge from S04A: fixed rules, reason with quote, real attempt check, one tip. The score comes after the reasons.
  - [ ] Record once per question. A regrade or better try keeps the better result and gives no second XP.
  - [ ] Suggest key `practice:grader:<hash of question>`. No question text in the log.
  - [ ] Add difficulty, fixed before grading, from the expected level.
  - [ ] Say that an AI judged it. Offer "Judge again" once.
  - [ ] Finish panel with `top_fix` as the next step. Save a learning note.
  - [ ] Do not record a Theoretical grade twice. That page uses the same action.
- Design: **Finish panel** above the detailed report, **Skill switch** at the top. Phone: result first, "Improve my answer" stays. Desktop: form left, report right as the shell does now.
- Step: S04A gives the judge. Connection is under G26 in S05. See open questions.
- Done when: one graded question gives one entry, and an empty or unrelated answer gives 0 XP with the reason.

## /test-yourself/mastery — Mastery

- Today: the person names a field and topics. The AI examines one topic with one or more turns and gives a verdict. Topics earn proof levels. It has a Hostile room, a mistake book and sources.
- Code: `features/path/mastery/` (`components/MasteryApp.tsx`, `Examine.tsx`, `HostileRoom.tsx`, `actions.ts`, `room-actions.ts`, `lib/next-step.ts`).
- Loop: Prove.
- XP: a finished exam logs `path:mastery:<examId>`, and a closed room logs `path:mastery-room:<roomId>`. Both are `session`, area Knowledge. A dispute removes the entry.
- Skill: fields are not tied to a skill. The entry still gets the active skill. Skill switch yes, subskill later. Practice/Test no switch.
- Merge: none.
- Change:
  - [ ] Make the exam `measured` with a result and a difficulty from its proof level. Reuse the verdict.
  - [ ] Hostile room stays `session`: it is practice and changes no proof level.
  - [ ] Apply the main area rule, or the switch, so an unrelated field does not raise the active skill.
  - [ ] Show the **Finish panel** after the verdict. A dispute must update it.
  - [ ] Accept `?topic=`. Save a learning note with the weak point.
  - [ ] Keep its own next-step card. The Finish panel's next step must not contradict it.
- Design: **Finish panel** in the Examine view. Phone: the five views wrap as now, answer box full width. Desktop: unchanged layout.
- Step: W06.
- Done when: one exam gives one entry with a result, and disputing it removes the XP.

## /test-yourself/scores — Scoreboard

- Today: numbers for the active path of My Path: measures, results, personal best, trend, CSV. With no path it links to `/path/map`.
- Code: `app/(authenticated)/test-yourself/scores/page.tsx`, `features/path/scores/`.
- Loop: Review. It also holds evidence for evidence trials.
- XP: each result logs `score:<id>`, `measured`. Area is Body for sport, Knowledge for medicine, else Craft. Deleting removes it.
- Skill: scoped to a path, not a skill. No switch, no Practice/Test.
- Merge: G02, only if approved.
- Change:
  - [ ] Keep the entries and keys. Apply the "without the switch" skill rule.
  - [ ] Let an evidence trial read the targets and results. Never invent a physical target.
  - [ ] The skill record shows a summary and links here. With G02, it holds the whole page.
  - [ ] A short "counted" line with XP after saving. Not the full Finish panel for a correction or an old result.
- Design: no new layout. Phone and desktop stay.
- Step: S07, then S08.
- Done when: a saved result shows on the skill record, and old results and CSV still work.

## /test-yourself/challenges — Challenge Giver

- Today: topic, type, level, time and count. The AI writes challenges. The person can keep them and have an answer checked against the criteria. A passed check offers a harder one. Nothing is logged.
- Code: `features/learning/challenges/` (`components/ChallengesPage.tsx`, `ChallengeResults.tsx`, `AnswerPanel.tsx`, `actions.ts`).
- Loop: Practise.
- XP: none today. A checked answer should log `measured` once per challenge.
- Skill: it already sends the active skill. Skill switch and subskill yes. Practice/Test no switch yet.
- Merge: G01, only if approved. Then it becomes a quest source and leaves the menu.
- Change:
  - [ ] `checkChallengeAnswer`: record once per challenge, with difficulty from the level set before generating. The server must know the challenge, not only the sent text.
  - [ ] "Done" or "Keep" alone gives no XP.
  - [ ] Show the **Finish panel** after a check. The harder challenge stays the next step.
  - [ ] Accept `?topic=`. Use it as a side quest.
- Design: **Skill switch**, **Finish panel** under the checked answer. Phone: keep the sticky main button. Desktop: unchanged.
- Step: no step yet.
- Done when: one checked answer gives one entry, and a second check of it gives no more XP.

## /remember/memory-revision — Spaced Revision, Today

- Today: shows saved sets and quiz questions that are due, with one main button.
- Code: `app/(authenticated)/remember/memory-revision/page.tsx`, `features/learning/memory/components/TodayView.tsx`, `lib/today.ts`, `lib/tabs.ts`.
- Loop: Review.
- XP: none here. Reviews are logged where they are done.
- Skill: data is already per skill. Switch and subskill no on this screen. Practice/Test no.
- Merge: G24, only if approved. It is the home.
- Change:
  - [ ] Show new missed questions from MCQs under their topic.
  - [ ] Daily quests can use due counts. No new rule here.
- Design: keep the **Tabs page** look of `MemoryTabs`. Phone: one column, two-by-two tabs. Desktop: two lists side by side.
- Step: S05.
- Done when: an MCQ mistake sent to Review appears as due here.

## /remember/memory-revision/sets — Saved sets

- Today: lists saved mnemonic sets, due ones first.
- Code: `app/(authenticated)/remember/memory-revision/sets/page.tsx`.
- Loop: Review.
- XP: none. It is a list.
- Skill: per skill already. No switch.
- Merge: G24, only if approved.
- Change:
  - [ ] No needed change. Check the redirects if G24 is approved.
- Design: as now.
- Step: no step yet.
- Done when: old sets still open.

## /remember/memory-revision/[id] — Review one set

- Today: recall, reveal, then grade Again, Hard, Good or Easy. Missed items can join the question bank. Retention steps can be ticked.
- Code: `features/learning/memory-revision/components/RevisionDetail.tsx`, `actions/crud.ts`, `lib/scheduler.ts`.
- Loop: Review.
- XP: grading logs `learning:revision:<id>:<day>`, proof `self` (the default), so 5 XP, once per set and day.
- Skill: per skill already. No switch. Subskill when the set has one. Practice/Test no.
- Merge: G24, only if approved.
- Change:
  - [ ] Keep the key and `self`: the person grades themself.
  - [ ] Show the **Finish panel** after grading. Keep "Next set" as the main next step.
  - [ ] Save a learning note with the skill and topic. No typed recall text.
  - [ ] The agent tool must use the same key (S01A).
- Design: **Finish panel** replaces the notice line. Phone: the grade bar stays pinned. Desktop: panel under the hooks.
- Step: S05, S01A.
- Done when: screen and chat grading of one set on one day give one entry.

## /remember/memory-questions — Question Bank

- Today: make questions from text with AI or by hand, filter by topic, start a quiz. `?topic=` fills the form.
- Code: `features/learning/memory-questions/components/QuestionBankPage.tsx`, `actions/crud.ts`.
- Loop: Review.
- XP: none. Making questions is not practice.
- Skill: per skill, and generation sends the skill. Switch yes if `loop.ts` says so. Subskill yes, as a field on a question.
- Merge: G24, only if approved.
- Change:
  - [ ] Accept missed MCQ items without duplicates. Keep the question and answer from the stored set, not from the browser.
  - [ ] Keep the subskill id on those questions.
  - [ ] One next step after adding: "Quiz this topic".
- Design: **Handoff**. No layout change.
- Step: S05.
- Done when: sending the same mistakes twice adds them once.

## /remember/memory-questions/[id] — One question

- Today: reveal the answer, edit or delete. No grading.
- Code: `features/learning/memory-questions/components/QuestionDetail.tsx`.
- Loop: Review.
- XP: none. Reading an answer gives nothing.
- Skill: no switch, no Practice/Test.
- Merge: G24, only if approved.
- Change:
  - [ ] No change.
- Design: as now.
- Step: none.
- Done when: old question links still open.

## /remember/memory-quiz — Memory Quiz

- Today: due questions one by one, or early practice. Recall, reveal, mark knew or missed. A topic chooser and round counts.
- Code: `features/learning/memory-questions/components/QuizPage.tsx`, `lib/review.ts`, `actions/crud.ts` (`answerAndPickNextAction`), `features/learning/memory-quiz/`.
- Loop: Review.
- XP: every answer logs `learning:quiz:<attemptId>`, `measured`, knew or missed alike. So 20 answers give 600 XP today.
- Skill: per skill already. No switch. Practice/Test no.
- Merge: G24, only if approved. Then one entry per quiz day.
- Change:
  - [ ] S02: the repeat cap of 3 full entries a day applies. Do not add a second cap.
  - [ ] End of a round: one **Finish panel** with knew and missed. Not one per card.
  - [ ] Early practice is review of known answers. See open questions.
  - [ ] Accept `?topic=` as today.
- Design: **Finish panel** where the session summary is now. Phone and desktop keep the card layout.
- Step: S02 for the cap, S05 for the panel.
- Done when: after 20 answers in a day, XP stops growing at the cap and the panel says why.

## /remember/memory-helper — Create mnemonics

- Today: paste facts. The AI gives memory hooks and a retention plan. The set can be saved for revision.
- Code: `features/learning/memory-helper/components/pages/MemoryHelperPage.tsx`, `actions/process.ts`, `features/learning/memory-revision/components/SaveSetButton.tsx`.
- Loop: Learn.
- XP: none. The AI made the hooks. Review gives the XP.
- Skill: it sends the active skill. Skill switch yes. Subskill optional, kept on the saved set. Practice/Test no.
- Merge: G24, only if approved.
- Change:
  - [ ] Accept `?topic=`.
  - [ ] After saving, one next step: open the set for review.
  - [ ] Add the skill switch when `loop.ts` lists it.
- Design: **Skill switch**, **Handoff**. No layout change.
- Step: no step yet. S05 does not own this folder.
- Done when: save leads to review in one tap and creating alone logs nothing.

## /remember/memory — Memory Drills

- Today: one suggested drill, then cards for words, numbers, names, shopping list and palace, with levels 1 to 10.
- Code: `features/gym/memory/components/MemoryHub.tsx`, `lib/levels.ts`, `lib/next.ts`.
- Loop: Review (`GAME_RULES.md` puts Memory drills there).
- XP: none on this page.
- Skill: shared across skills. No switch, no subskill, no Practice/Test.
- Merge: G25, only if approved. It is the home.
- Change:
  - [ ] No needed change. The "My progress" link follows S10.
- Design: as now.
- Step: W06 for the folder.
- Done when: levels match the history.

## /remember/memory/[exercise] — One drill

- Today: study, hide, type. The level goes up at 80% and down under 50%. Words, numbers, names and list.
- Code: `features/gym/memory/components/DrillTrainer.tsx`, `shared.tsx`, `actions.ts` (`recordRoundAction`).
- Loop: Review.
- XP: each round logs `gym:memory:<random id>`, `measured`, area Mind, with correct and total. The id is new on every call, so a repeated save counts twice.
- Skill: no switch, as the rules say for drills made by code. It counts for the active skill only if that skill's main area is Mind.
- Merge: G25, only if approved.
- Change:
  - [ ] `recordRoundAction`: give each round a stable id so a repeat counts once.
  - [ ] Set difficulty from the drill level, fixed before the round. See open questions.
  - [ ] Show the **Finish panel**. Keep "Next drill" as the main next step.
  - [ ] Apply the main area rule.
- Design: **Finish panel** on the result screen. Phone: one column, big inputs. Desktop: panel above the marks.
- Step: W06. Repeat cap in S02.
- Done when: one round gives one entry and the panel shows honest XP.

## /remember/memory/palace — Memory palace

- Today: save routes, place items, walk and recall. The last walk is kept on the palace.
- Code: `features/gym/memory/components/PalaceGym.tsx`, `PalaceWalk.tsx`, `actions.ts`.
- Loop: Review.
- XP: a walk is logged as a drill round (`gym:memory:`, `measured`, Mind). Saving a palace gives nothing.
- Skill: same as the drills.
- Merge: G25, only if approved.
- Change:
  - [ ] Same as the drill page: stable id, difficulty, Finish panel, main area rule.
- Design: **Finish panel** after the walk. Phone and desktop keep the current layout.
- Step: W06.
- Done when: one walk gives one entry, and old palaces open.

## Open questions

1. The MCQ form starts at `advanced` and the server schema says `intermediate` (F3 notes both). Which start value is right with no subskill?
2. F3: which skill gets XP for a typed topic with no subskill? `recordActivity` uses the active skill today.
3. F3: which area is an MCQ set? The guide assumes the rules for the skill's main area, or Knowledge. Please confirm.
4. "Generate more": is the added batch a new set? What if the first set is unfinished? What about a test?
5. Practice MCQ: is an unfinished set ever recorded? What is a "real try" before "Show the answer"?
6. Practice MCQ: ask "How sure were you?" before or after the answer is revealed?
7. Theoretical: do the evaluation criteria count as a hint?
8. Performance Grader is in G26 and S05, but S05 does not own `features/practice/grader/`. Who connects it?
9. No step owns Challenges or Create mnemonics. Which cards should?
10. Memory Quiz: does early practice give XP? Answers are already known.
11. Memory Drills: how do levels 1 to 10 map to the four difficulties?
12. Mastery: how do its proof levels map to difficulty, and may one field stay shared across skills?
13. `components/pages/TestingPortalPage.tsx` seems unused (no import found). Remove it later?

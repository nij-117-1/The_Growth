# 085 Memory Quiz (/remember/memory-quiz)

## Goal
A short recall round on the questions due now: say the answer, reveal it, mark it knew or missed, move on. Users are learners who keep a Question Bank. Success means they can start the right round in one step and can see how the round is going.

## Achieves the goal?
Partly. The loop works, but:
- Quizzing one topic needed a Question Bank detour or a hand-typed `?topic=` URL. The quiz had no topic choice of its own.
- An empty bank showed one generic line and a button, with no example of what a quiz looks like.
- Progress for the round was a single grey text line. Nothing showed the shape of the round.

## What changed
- Topic chooser above the quiz: "All topics" plus one chip per topic, each with its due count. The current topic is marked with aria-current. Chips are plain links, so the URL and the page stay in step.
- Counts are re-read after each answer, so they match the "N due" status line.
- Round bar: a thin bar for this round's knew, missed and skipped. It is hidden until the first answer, and the text line above it is unchanged for screen readers.
- Empty bank: a worked example (marked "not saved to your bank") with a link to the Question Bank. A topic with no questions names the topic and offers "Quiz all topics".
- The old "Topic: X. Quiz all topics" line is replaced by the chooser.
- Server page loads the bank once with its asOf clock and summarises it. The summary is a pure function with tests.
- Kept as they were: reveal, typed answer (not saved), keyboard shortcuts, early practice, caught-up panel, session counts, and the retry-safe answer step.

## Files
- New: features/learning/memory-quiz/lib/topics.ts and topics.test.ts; components/QuizTopicChooser.tsx, QuizRoundBar.tsx, QuizEmpty.tsx.
- Changed: features/learning/memory-questions/components/QuizPage.tsx (only used by this app; it sits in the Question Bank's folder, so it was edited with care), app/(authenticated)/remember/memory-quiz/page.tsx, test_setup/e2e/specs/remember-memory-quiz.spec.ts (new chooser test).
- Adopted design comment is above `export function QuizPage`.

## Verified
- Type check (whole webui): 0 errors after the final edits.
- node:test: topics 6/6; memory-quiz quiz-session 6/6; memory-questions compare 4/4, review 16/16, quiz-session 7/7.
- QA as qa085 (fake data, real Question Bank form): empty and filled states, light and dark, 1366 and 390 wide. No sideways overflow, no console errors.
- Scripted walk as qa085: typed answer, reveal, knew, missed, skip. Chips are 36px on desktop and 44px on phone. Round bar shows all three outcomes.
- The spec as a copy signed in as qa085 (instead of e2e279): 7 of 7 pass.

## Not verified
- The committed spec (signs in as e2e279) fails in its addFakeSubject helper on /learn: after "Skip and add" the subject dialog stays open at step 2. That is before any quiz code runs and is outside this app. Not fixed here.
- quiz-actions.test.ts: "Cannot find module 'server-only'" (the known issue in the brief).
- Screen reader and full keyboard walk-through not done. Keyboard shortcuts are unchanged.
- Phone revealed state in dark mode, and the empty state in dark mode, not screenshotted.
- Contrast of white text on the primary green, as in the foundation report.
- QA data is shared. One record I added vanished once during a run, and the file was rewritten by another writer. I could not confirm the cause; my changes do not write this file.

## Shared requests
None.

## Open decisions for the owner
- Git: webui/src/app/(authenticated)/remember/memory-quiz/quiz-topics.ts is tracked in commit ced4ce1 ("fgr"), and that commit holds my first draft of the logic. I moved the file to features/learning/memory-quiz/lib/topics.ts, so the tracked path now shows as deleted. Nothing imports it. Restore or remove it in a commit. I ran no git commands that change anything.
- Grade with more than knew or missed (for example Again, Hard, Good). That changes the schedule, so it was not done.
- Ideas not built: swipe to grade on phones (risk of a wrong grade by accident) and spoken answers with AI grading (needs a model call and a new input path).

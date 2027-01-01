# Memory Quiz: requirements

Status key: Built, Partial, Not built, Unknown. Checks were done by reading the code.

## Functional

1. **MEMORY-QUIZ-FR-01** (Built): The quiz asks only questions that are due, in random order.
   - Check: with two due questions and one not due, the quiz shows only the two due ones.
   - Source: `webui/src/features/learning/memory-questions/lib/review.ts` (`isDue`, `pickQuestion`); `actions/crud.ts` (`pickQuizQuestionAction`).

2. **MEMORY-QUIZ-FR-02** (Built): A miss brings the question back straight away; a correct answer moves it further out.
   - Check: a knew answer at box 0 moves the question to box 1 (due in 1 day); a missed answer sets it due now.
   - Source: `lib/review.ts` (`applyReview`, `BOX_INTERVAL_DAYS`).

3. **MEMORY-QUIZ-FR-03** (Built): Early practice does not move the schedule on a correct answer.
   - Check: in early mode, "I knew it" leaves `dueAt` unchanged; the page shows "A correct answer does not move their next review."
   - Source: `lib/review.ts`; `components/QuizPage.tsx`.

4. **MEMORY-QUIZ-FR-04** (Built): Early practice shows each not-due question once per run, then says so.
   - Check: after every not-due question is shown, "No more questions to practise early" appears.
   - Source: `components/QuizStates.tsx` (`EarlyDonePanel`); `QuizPage.tsx` (`earlySeen`).

5. **MEMORY-QUIZ-FR-05** (Built): The quiz can be limited to one topic.
   - Check: `/remember/memory-quiz?topic=<name>` shows only that topic's questions; "Quiz all topics" returns to all.
   - Source: `webui/src/app/(authenticated)/remember/memory-quiz/page.tsx`; `memory-quiz/components/QuizTopicChooser.tsx`.

6. **MEMORY-QUIZ-FR-06** (Built): The typed answer is optional and is not saved.
   - Check: typing an answer and pressing Enter shows both answers; the hint says "It is not saved or sent anywhere."
   - Source: `components/QuizPage.tsx`.

7. **MEMORY-QUIZ-FR-07** (Built): A typed answer gets only a suggestion; the learner decides.
   - Check: the line "Suggestion from a simple text match: you knew it" (or "you missed it") ends with "You decide."
   - Source: `components/QuizPage.tsx`; `lib/compare.ts`.

8. **MEMORY-QUIZ-FR-08** (Built): A failed save keeps the question on screen and offers a retry.
   - Check: with the save failing, "Could not save your answer. Please try again." and "Save answer again" show.
   - Source: `components/QuizPage.tsx`.

9. **MEMORY-QUIZ-FR-09** (Built): A retried answer is not recorded twice.
   - Check: the same attempt id sent twice gives one review log entry.
   - Source: `types/index.ts` (`attemptId`); `lib/review.ts`.

10. **MEMORY-QUIZ-FR-10** (Built): Keyboard shortcuts work: Space or S shows the answer; K knew; M missed.
    - Check: pressing Space then K records a knew answer.
    - Source: `components/QuizPage.tsx`.

11. **MEMORY-QUIZ-FR-11** (Unknown): The layout works on phones, including the pinned answer buttons.
    - Check: the answer buttons stay above the bottom edge at 390 px.
    - Source: class names only; not run.

## Non-functional

- **Privacy**: the typed answer stays in the browser; the quiz calls no model. Built. Source: `QuizPage.tsx`.
- **Accessibility**: the question is announced; errors use alert and status roles; shortcuts are listed on screen. Built. Source: `QuizPage.tsx`, `QuizStates.tsx`.
- **Retention**: the review log keeps the newest 100 answers per question. Built. Source: `lib/review.ts` (`REVIEW_LOG_LIMIT`).
- **Session counts** are lost when the tab closes. Built (by design). Source: `lib/quiz-session.ts`.

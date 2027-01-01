# Question Bank: requirements

Status key: Built, Partial, Not built, Unknown. Checks were done by reading the code.

## Functional

1. **QUESTION-BANK-FR-01** (Built): Questions can be generated from pasted content, in a chosen count and type.
   - Check: content of at least 5 characters, Auto count, and "Recall (short answer)" give "Added N AI-generated questions to your bank."
   - Source: `components/QuestionBankPage.tsx`; `actions/crud.ts` (`generateMemoryQuestionsAction`); `lib/generate.ts`; `lib/options.ts`.

2. **QUESTION-BANK-FR-02** (Built): Generation only happens when the learner presses Generate; the example fills the form without sending anything.
   - Check: clicking the example shows the water cycle text and no request is made until Generate.
   - Source: `QuestionBankPage.tsx` (comment on `EXAMPLE`).

3. **QUESTION-BANK-FR-03** (Built): A question can be written by hand.
   - Check: a question of 3 characters and an answer of 1 character are saved and appear at the top of the list.
   - Source: `components/AddQuestionForm.tsx`; `actions/crud.ts` (`addMemoryQuestionAction`).

4. **QUESTION-BANK-FR-04** (Built): Empty answers and repeated questions within a topic are dropped from generated output.
   - Check: a model result with a repeat is not added twice; if nothing is new, "The model returned no new questions for this topic. Try again or change the text." shows.
   - Source: `actions/crud.ts` (the filter before saving).

5. **QUESTION-BANK-FR-05** (Built): The list can be searched and filtered by topic, and is 10 per page.
   - Check: a search for a word shows only matches; with 11 questions the pager reads "Page 1 of 2".
   - Source: `QuestionBankPage.tsx` (`PAGE_SIZE`).

6. **QUESTION-BANK-FR-06** (Built): A question's wording can be edited without losing its review history.
   - Check: after Save changes, "Recalled N of N times" and the due line stay the same.
   - Source: `components/QuestionDetail.tsx`; `actions/crud.ts` (edit action).

7. **QUESTION-BANK-FR-07** (Built): A question is deleted only after a confirm.
   - Check: one tap on Delete question shows "Delete “<question>”? This cannot be undone."; Keep question cancels.
   - Source: `components/QuestionDetail.tsx`.

8. **QUESTION-BANK-FR-08** (Built): Boxes and gaps follow the fixed schedule.
   - Check: a correct answer at box 1 moves the question to box 2 and its due time 3 days later.
   - Source: `lib/review.ts` (`BOX_INTERVAL_DAYS`, `applyReview`).

9. **QUESTION-BANK-FR-09** (Built): An early correct answer does not move the schedule.
   - Check: a correct answer before `dueAt` leaves `dueAt` unchanged.
   - Source: `lib/review.ts` (header comment and logic).

10. **QUESTION-BANK-FR-10** (Unknown): Layout works on phones.
    - Check: the bank and one question at 390 px with no horizontal scroll.
    - Source: class names only; not run.

## Non-functional

- **Privacy and AI transparency**: the page shows "Your text is sent to the AI model set up for your account." Built. Source: `QuestionBankPage.tsx`.
- **Retention**: reviewLog is capped at 100 entries. Built. Source: `lib/review.ts` (`REVIEW_LOG_LIMIT`).
- **Accessibility**: named regions for the edit form, the confirm panel, and the pager; keyboard works on the answer steps. Built. Source: `QuestionDetail.tsx`, `QuestionBankPage.tsx`.
- **Language**: English text. Built.

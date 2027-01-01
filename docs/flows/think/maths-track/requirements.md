# Maths track: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **MATHS-FR-01**: The app has ten topics, each with a title and a blurb.
  - Status: Built.
  - Acceptance check: the start page lists "Adding and subtracting", "Multiplying", "Dividing", "Fractions", "Percentages", "Discounts, change and interest", "Ratios", "Units", "Chance", "Reading data".
  - Source: `webui/src/features/gym/maths/lib/topics.ts` (`TOPIC_INFO`, `TOPICS`).
- **MATHS-FR-02**: A starting check gives one question per topic, at level 2, and sets each topic's starting level.
  - Status: Built.
  - Acceptance check: finish the check with all answers right; each topic card reads "Level 2 of 3" and the summary reads "Starts at level 2".
  - Source: `lib/progress.ts` (`applyMaths`, placement branch); `lib/round.ts` (`startRound`).
- **MATHS-FR-03**: A topic round has six questions on one topic at the current level.
  - Status: Built.
  - Acceptance check: start a topic; the progress strip shows six segments.
  - Source: `lib/round.ts` (`ROUND`, `startRound`).
- **MATHS-FR-04**: Two right answers in a row raise a topic's level; one wrong answer lowers it; levels stay from 1 to 3.
  - Status: Built.
  - Acceptance check: two right counted answers at level 1 move the topic to level 2.
  - Source: `lib/progress.ts` (`applyMaths`).
- **MATHS-FR-05**: A wrong answer adds a similar question, which is practice and not counted.
  - Status: Built.
  - Acceptance check: miss a question; the next question shows " · a similar one" and the summary's level moves are unchanged by it.
  - Source: `lib/round.ts` (`checkRound`).
- **MATHS-FR-06**: A right answer after "Show me the first step" is practice and does not move the level.
  - Status: Built.
  - Acceptance check: press "Show me the first step", then a right answer; the summary reads " 1 right with a hint, not counted.".
  - Source: `lib/round.ts` (`counts`); `RoundSummary.tsx`.
- **MATHS-FR-07**: Missed kinds return on a review schedule, and a review round gathers up to six due kinds.
  - Status: Built.
  - Acceptance check: miss a question, then open the start page; "Try missed ones again (1 due)" shows only when the schedule says it is due.
  - Source: `lib/progress.ts` (`dueKinds`, `applyMaths`); `lib/round.ts` (`startRound`, review mode).
- **MATHS-FR-08**: The starting check can be redone.
  - Status: Built.
  - Acceptance check: after the check, "Redo the starting check" is shown on the start page.
  - Source: `TrackHome.tsx`.
- **MATHS-FR-09**: A round can be paused and resumed in the same tab.
  - Status: Built.
  - Acceptance check: press "Pause, finish later"; the start page shows "You have a round waiting"; "Resume" reopens it at the same question.
  - Source: `MathsTrack.tsx`; `QuestionCard.tsx`; `TrackHome.tsx`.
- **MATHS-FR-10**: "Stop without saving" drops the round and saves nothing.
  - Status: Built.
  - Acceptance check: press "Stop without saving"; the record is unchanged.
  - Source: `QuestionCard.tsx`; `MathsTrack.tsx` (`discard`).
- **MATHS-FR-11**: A failed save keeps the answers on screen and offers a retry.
  - Status: Built.
  - Acceptance check: with the save failing, the alert "This round could not be saved. Your answers are still here." shows, with "Try saving again".
  - Source: `RoundSummary.tsx`; `MathsTrack.tsx` (`save`).
- **MATHS-FR-12**: Answers are checked in the browser. Fractions, decimals, percentages, and thousands separators are accepted.
  - Status: Built.
  - Acceptance check: "3/4", "75%", "0,5" and "1,200" are read as numbers.
  - Source: `lib/topics.ts` (`parseAnswer`, `isRight`).
- **MATHS-FR-13**: The summary shows each topic's move in plain words.
  - Status: Built.
  - Acceptance check: a topic that moved up shows "Up to level 2".
  - Source: `RoundSummary.tsx`.
- **MATHS-FR-14**: The next topic to practise is suggested.
  - Status: Built.
  - Acceptance check: with one topic at level 1 and the check done, the next-step card reads "Next: {topic}".
  - Source: `lib/progress.ts` (`suggestedTopic`).

## Non-functional

- **MATHS-NFR-01**: The owner comes from the server session for every save.
  - Status: Built.
  - Acceptance check: the save action calls `validateIdentity()`.
  - Source: `webui/src/features/gym/maths/actions.ts`.
- **MATHS-NFR-02**: No AI is used, and no typed text is sent to a model.
  - Status: Built.
  - Acceptance check: no AI import in the maths feature.
  - Source: `webui/src/features/gym/maths/`.
- **MATHS-NFR-03**: The page says there is no timer.
  - Status: Built.
  - Acceptance check: the intro line reads "there is no timer".
  - Source: `MathsTrack.tsx`.
- **MATHS-NFR-04**: Typed answer text is 16px or larger on phones so the screen does not zoom on focus.
  - Status: Built in the code. Not run on a phone.
  - Acceptance check: the answer box computes to 16px or more at phone width.
  - Source: `QuestionCard.tsx` (`text-lg`, `md:text-lg`); `webui/src/app/(authenticated)/think/layout.tsx`.

# Daily Language Lesson: requirements

Status meanings: **Built** (code does it), **Partial** (some of it), **Not built**, **Unknown** (checked by reading only).

## Functional

- **DAILY-LANGUAGE-LESSON-FR-01**: Shows up to ten saved words that are due, longest overdue first, in a review round.
  - Status: Built.
  - Acceptance: with at least one due word of the target language, the Review step shows at most ten cards.
  - Source: `webui/src/features/linguistic/today/lib/session.ts` (`REVIEW_MAX`), `webui/src/features/linguistic/words/lib/words.ts` (`dueWords`), `today/page.tsx`.
- **DAILY-LANGUAGE-LESSON-FR-02**: Chooses the next place: the first place never practised, otherwise the one practised longest ago.
  - Status: Built.
  - Acceptance: with no practice, the first place ("Meeting people") is offered.
  - Source: `today/lib/session.ts` (`pickPlace`).
- **DAILY-LANGUAGE-LESSON-FR-03**: Gives three to five phrases for the place, each with listen and save.
  - Status: Built.
  - Acceptance: "Show me the phrases" shows three to five phrase rows, each with "Listen" and "Save word".
  - Source: `today/lib/schemas.ts` (`LessonSchema`), `today/components/LearnStep.tsx`, `assistant/components/PhraseRow.tsx`.
- **DAILY-LANGUAGE-LESSON-FR-04**: Runs a three-answer scene; each answer gets feedback and a reply in character.
  - Status: Built.
  - Acceptance: after three answers, "Finish session" appears and the text area is gone.
  - Source: `today/components/SceneStep.tsx`, `today/actions/today.ts` (`todayReplyAction`).
- **DAILY-LANGUAGE-LESSON-FR-05**: Adds each wrong scene answer's correction to My Words, and records it as a mistake.
  - Status: Built.
  - Acceptance: a wrong answer adds one mistake entry and one saved word (source `mistake`), and the wrap-up lists it under "These corrections are now in My Words for review:".
  - Source: `today/actions/today.ts`, `memory/store.ts` (`recordMistake`), `today/components/WrapUp.tsx`.
- **DAILY-LANGUAGE-LESSON-FR-06**: Records the session as practice when it reaches done, if something was learned or answered.
  - Status: Built.
  - Acceptance: reaching done with a lesson or a scene answer adds a practice entry and an activity log entry; with neither, nothing is recorded.
  - Source: `today/components/TodaySession.tsx` (`advance`, `record`), `today/lib/session.ts` (`practised`), `memory/store.ts` (`recordPractice`).
- **DAILY-LANGUAGE-LESSON-FR-07**: Lets the learner skip the learn and use steps, and stop the review round.
  - Status: Built.
  - Acceptance: "Skip this step" is shown on Learn and Use; "Stop for now" on the review round moves to Learn.
  - Source: `TodaySession.tsx`, `features/linguistic/words/components/ReviewRound.tsx`.
- **DAILY-LANGUAGE-LESSON-FR-08**: Keeps the session across a reload for 18 hours.
  - Status: Built.
  - Acceptance: after reload within 18 hours, the same step and place are shown; after 18 hours, a new session starts.
  - Source: `today/lib/session.ts` (`currentSession`, `SESSION_HOURS`), `TodaySession.tsx` (`usePersistedState`).
- **DAILY-LANGUAGE-LESSON-FR-09**: Shows how many places have been practised.
  - Status: Built.
  - Acceptance: start card shows "Places covered: {n} of 12" after a practice.
  - Source: `today/lib/session.ts` (`placesCovered`), `TodaySession.tsx`.
- **DAILY-LANGUAGE-LESSON-FR-10**: Labels every model-made line as AI-generated and states what is sent to the model.
  - Status: Built.
  - Acceptance: the start card and the lesson and scene steps show the notices quoted in flow.md.
  - Source: `TodaySession.tsx`, `LearnStep.tsx`, `SceneStep.tsx`.
- **DAILY-LANGUAGE-LESSON-FR-11**: Links to Everyday Phrases for the same place and to a longer Language Roleplay.
  - Status: Built.
  - Acceptance: the two links on the done screen go to `/linguistic/everyday?place=<id>` and `/linguistic/roleplay?place=<id>`.
  - Source: `today/components/WrapUp.tsx`.

## Non-functional

- **DAILY-LANGUAGE-LESSON-NFR-01** (accessibility): Buttons are at least 44 px tall on phones; the station list has a label and marks the current step.
  - Status: Partial. Buttons: Built (`h-11`). Screen-reader behaviour of the recorder and the scene: Unknown (not run).
  - Source: `TodaySession.tsx`, `SessionTrack.tsx`, `SayItBack.tsx`.
- **DAILY-LANGUAGE-LESSON-NFR-02** (retention): Generated lessons are kept per user, up to 100 per file; mistakes up to 200; practice up to 300.
  - Status: Built.
  - Source: `shared/cache.ts` (`ENTRIES_MAX`), `memory/memory.ts` (`MISTAKES_MAX`, `PRACTICE_MAX`).
- **DAILY-LANGUAGE-LESSON-NFR-03** (privacy): Personal answers and mistakes go to the AI model; the start card says so.
  - Status: Built (notice). Review against the privacy rules: Unknown (not reviewed under `eu-compliance-review`).
  - Source: `TodaySession.tsx`, `today/actions/today.ts`.
- **DAILY-LANGUAGE-LESSON-NFR-04** (performance): Page is rendered per request (`force-dynamic`).
  - Status: Built.
  - Source: `today/page.tsx`.

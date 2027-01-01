# Riddles: requirements

Status meanings: Built (in the code), Partial (in the code with a known gap), Not built, Unknown (not confirmed in the code).

## Functional

- **RIDDLES-FR-01**: The person can write a riddle at a chosen level, or at a random level, with an optional theme.
  - Status: Built.
  - Acceptance check: press "Give me a riddle" with the theme empty; a riddle with the label "Riddle" and the "Your answer" box appears.
  - Source: `RiddlePage.tsx`; `RiddleSettings.tsx`; `actions/index.ts` (`generateRiddleAction`).
- **RIDDLES-FR-02**: The person can check a guess, and the AI gives a verdict, feedback, and a thought redirection.
  - Status: Built.
  - Acceptance check: type a guess and press "Check answer"; the verdict reads "Correct" or "Not quite" with the guess in quotation marks.
  - Source: `RiddleResult.tsx`; `actions/index.ts` (`evaluateRiddleAction`).
- **RIDDLES-FR-03**: Hints come one at a time on request, and never the solution.
  - Status: Built.
  - Acceptance check: press "Get a hint" twice; two hints are listed; the hint tool description says it does not reveal the answer.
  - Source: `RiddleResult.tsx`; `actions/index.ts` (`riddleHintAction`).
- **RIDDLES-FR-04**: The solution is hidden until the riddle is solved or the person opens it.
  - Status: Built.
  - Acceptance check: with a riddle open and unsolved, the solution text is not shown; "See the explanation" shows it.
  - Source: `RiddleResult.tsx` (`solutionVisible || gaveUp`).
- **RIDDLES-FR-05**: Giving up needs two taps.
  - Status: Built.
  - Acceptance check: press "Give up"; the label reads "Tap again to reveal"; press again; the solution shows and the riddle is marked as given up.
  - Source: `RiddleResult.tsx`; `RiddlePage.tsx` (`handleToggleSolution`).
- **RIDDLES-FR-06**: A riddle solved on the first try with no hints offers a harder level, and a given-up riddle offers an easier level.
  - Status: Built.
  - Acceptance check: solve a riddle of "intermediate" level on the first try with no hint; the button reads "Try a harder one (expert)".
  - Source: `RiddleResult.tsx` (`otherLevel`).
- **RIDDLES-FR-07**: Past riddles can be reopened, and the history can be cleared with two taps.
  - Status: Built.
  - Acceptance check: open a past row with "Open again"; clear history with two taps; the list is empty.
  - Source: `RiddleHistory.tsx`; `RiddlePage.tsx` (`handleResume`).
- **RIDDLES-FR-08**: The record shows how many riddles were played, solved, and solved on the first try.
  - Status: Built.
  - Acceptance check: after one solved riddle, the counts read "Played 1", "Solved 1", "First try 1".
  - Source: `lib/history.ts` (`riddleStats`); `RiddlePage.tsx`.
- **RIDDLES-FR-09**: A reply for a riddle that has been replaced is dropped.
  - Status: Built.
  - Acceptance check: start a check, then write a new riddle before the check returns; the old verdict does not appear.
  - Source: `RiddlePage.tsx` (riddle text checks in the request handlers).
- **RIDDLES-FR-10**: A warm-up example is shown with no model call, labelled as not AI-written.
  - Status: Built.
  - Acceptance check: the start view shows "Warm up · example, not AI-written" and the answer is in "Show the answer".
  - Source: `components/form/RiddleExample.tsx`.
- **RIDDLES-FR-11**: The person can keep several named sessions.
  - Status: Built (in the page wrapper). Full behaviour is with the sessions feature.
  - Acceptance check: the session bar is in the header.
  - Source: `webui/src/app/(authenticated)/think/riddle/page.tsx`; `RiddlePage.tsx`.
- **RIDDLES-FR-12**: A session id in the address is used only when it has the allowed shape.
  - Status: Built.
  - Acceptance check: open `/think/riddle?session=bad/value`; the value is ignored.
  - Source: `webui/src/app/(authenticated)/think/riddle/page.tsx` (`SESSION_ID`).

## Non-functional

- **RIDDLES-NFR-01**: The AI call runs on the server with the person's own AI settings.
  - Status: Built.
  - Acceptance check: the actions call `getLlmForCurrentUser`.
  - Source: `actions/index.ts`.
- **RIDDLES-NFR-02**: The app says that the answer and the riddle are sent to the AI model.
  - Status: Built.
  - Acceptance check: the note "Your answer and this riddle are sent to your AI model to be checked." is under the answer box.
  - Source: `RiddleResult.tsx`.
- **RIDDLES-NFR-03**: The solution is not sent to the AI model when the riddle is hidden.
  - Status: Partial. The solution is sent to the model on each check and hint, as the model needs it to judge answers. The app does not say so on screen.
  - Acceptance check: inspect a check request; the solution field is present.
  - Source: `RiddlePage.tsx` (`handleEvaluate`, `handleHint`); `actions/index.ts`.
- **RIDDLES-NFR-04**: Keyboard users can check an answer with Enter.
  - Status: Built in the code. Not run with a keyboard in a browser.
  - Acceptance check: type in the answer box and press Enter; the check runs.
  - Source: `RiddleResult.tsx` (`handleAnswerKeyDown`).

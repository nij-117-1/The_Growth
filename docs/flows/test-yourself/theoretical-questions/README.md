# Theoretical Questions (`theoretical-questions`)

## Summary

Theoretical Questions writes open-ended questions on a topic: scenario and reasoning questions that ask the person to explain, design or justify, not to pick an answer. The person writes an answer in their own words (or attaches a photo of a handwritten one), and the app grades it against the question's evaluation criteria, with a score out of 10, strengths, weaknesses, a top fix and an improved answer. The person can also ask the AI for a model answer to any question.

Short terms:

- **Focus area**: a short label saying what the question tests.
- **Evaluation criteria** (shown as "Hint: what a great answer covers"): the points a strong answer meets, in a folded box.
- **Grade**: the score, strengths, weaknesses and feedback that the Performance Grader returns for an answer.
- **Model answer** ("Show a model answer"): an expert answer to the question, made by the Expert Answer feature.
- **Session**: a named workspace on the server that keeps this tool's inputs, answers and grades for the signed-in account.

## Where it is reached

- **Navigation board**: the Test yourself category, group "Practise", item "Theoretical" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL**:
  - `/test-yourself/theoretical` (the only page route; sub-paths are passed to the same page).
- **Redirects from old addresses** (permanent, in `webui/next.config.ts`):
  - `/practice/theoretical` and `/practice/theoretical/...` go to `/test-yourself/theoretical`.
- **Page title**: "Theoretical Questions | Test yourself" (`webui/src/app/(authenticated)/test-yourself/theoretical/page.tsx`).

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs**: None.
- **Modes inside the question set**:
  - **One by one** (the default): one question at a time, with "Previous" and "Next" and a "Next question" button after a grade.
  - **List**: every question on one page, with the same per-question controls.
  - The mode is chosen with the "Question view" toggle and is not saved.
- **Shared design and data**: uses the Testing Portal shell, draft hook and session wrapper. Grading is done by the Performance Grader's action (`webui/src/features/practice/grader/actions/evaluate.ts`) and its feedback view, so the grading rules are the grader's. Model answers come from the Expert Answer action. Its own saved data is separate.

## Access

- The section layout (`webui/src/app/(authenticated)/test-yourself/layout.tsx`) calls `validateIdentity()`.
- The model must be configured for the person. Otherwise: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."
- Rate limit: 30 AI calls per person per minute by default (`AI_CALLS_PER_MINUTE` can change it). Over the limit: "You have made many AI requests in a short time. Wait a minute and try again."

## Exits and outcomes

- **Generate Questions**: makes a new set. The form says a new set replaces these questions and any answers saved for them.
- **Generate more**: adds questions and keeps the ones already answered.
- **Grade my answer** (per question): saves a grade for that question.
- **Show a model answer** (per question): saves an expert answer for that question.
- **Reset to defaults** (draft control, two taps): restores the form defaults and clears the current result.
- **Clear this question set** (two taps, inside a session): removes the saved draft for this session only. The label uses the session label "question set" (`theoretical/page.tsx`).
- **Copy** and **Download**: copy or download the question list as Markdown (`theoretical-questions.md`).

## Open questions

- Answers and grades are saved per question text. If a set is replaced, the saved answers for questions not on screen are removed the next time the set is shown.
- Nothing was run in a browser. Screen text and behaviour were read from the source files.
- The grading model runs at a low temperature (0.2) and the question generator at 0.4; the effect on score consistency was not tested.

## Index

- [architecture.md](architecture.md): parts of the app, request path, AI calls.
- [flow.md](flow.md): the pages in order, with the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the saved records and their fields.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related apps: [Performance Grader](../performance-grader/README.md), [Expert Answer](../expert-answer/README.md), [MCQ Generator](../mcqs/README.md), [Challenges](../challenges/README.md).

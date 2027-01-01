# Performance Grader (`performance-grader`)

## Summary

The Performance Grader scores an answer the person has written (or photographed) to a question or task they were set. It returns a score out of 10, a band word (Solid, Partly right, Needs work), whether the objective was met, strengths, weaknesses, the one fix to make first, a stronger answer to compare with, and a full analysis. Each new answer to the same question adds a point to a trail of tries, so progress can be seen.

Short terms:

- **Objective** ("What a good answer must achieve"): the goal the answer should reach. Optional. If empty, the grader judges against a correct and complete answer to the question.
- **Situation**: the scenario the question sits in. Optional.
- **Expected level**: how deep the answer should go: Beginner, Intermediate or Expert (or a typed value).
- **Trail** ("Your tries on this question"): the scores of the last tries on the same question, up to six.
- **Session**: a named workspace on the server that keeps this tool's inputs and grades for the signed-in account.

## Where it is reached

- **Navigation board**: the Test yourself category, group "Start here", item "Performance Grader" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL**:
  - `/test-yourself/grader` (the only page route; sub-paths are passed to the same page).
- **Redirects from old addresses** (permanent, in `webui/next.config.ts`):
  - `/practice/grader` and `/practice/grader/...` go to `/test-yourself/grader`.
- **Page title**: "Performance Grader | Practice" (`webui/src/app/(authenticated)/test-yourself/grader/page.tsx`). The heading inside the page is "Performance Grader".

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs**: None.
- **Modes**: None. The page opens on the session list, then the form and the grade.
- **Related screen**: the Testing Portal page (`/practice/testing-portal`) still shows an older grader form (`GraderPage.tsx`) with the same saved key and the same grading action. That screen is not this route. See the open questions below.
- **Shared design and data**: the theoretical question page (see `../theoretical-questions/README.md`) uses the same grading action and feedback view, and keeps its own grades.

## Access

- The section layout (`webui/src/app/(authenticated)/test-yourself/layout.tsx`) calls `validateIdentity()`.
- The model must be configured for the person. Otherwise: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."
- Rate limit: 30 AI calls per person per minute by default (`AI_CALLS_PER_MINUTE` can change it). Over the limit: "You have made many AI requests in a short time. Wait a minute and try again."

## Exits and outcomes

- **Grade my answer**: grades the answer. The grade replaces the previous one on the page and is added to the trail.
- **Improve my answer** (phone, the button back to the form): returns to the form with the inputs kept.
- **Regenerate** (in the result actions): grades the same inputs again. The newest grade replaces the last point of the trail when the answer is unchanged.
- **Fill in an example** (empty form only): fills the fields with a made-up example.
- **Reset** (draft control, two taps): clears the form, the photo and the grade.
- **Copy** and **Download**: copy or download the grade as Markdown (`grade.md`).

## Open questions

- The Testing Portal page still renders an older grader form (`GraderPage.tsx`). It reads the same saved key (`practice.grader.v1`). Whether that page should be removed or kept was not decided in the code.
- "Regenerate" grades the current form values. If the person edited the answer after the last grade, the new grade describes the new text, and the trail treats it as a new answer. Read from the code; not tested.
- Nothing was run in a browser. Screen text and behaviour were read from the source files.

## Index

- [architecture.md](architecture.md): parts of the app, request path, AI call.
- [flow.md](flow.md): the pages in order, with the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the saved records and their fields.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related apps: [Theoretical Questions](../theoretical-questions/README.md), [Expert Answer](../expert-answer/README.md), [Challenges](../challenges/README.md).

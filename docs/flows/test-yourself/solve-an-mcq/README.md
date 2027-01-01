# Solve an MCQ (`solve-an-mcq`)

## Summary

Solve an MCQ takes an existing multiple-choice question (MCQ: a question with labelled options, most often A to D) and returns the option the model judges correct, with the reasoning for each option. The question can be typed, pasted as a whole (it is split into the fields), or given as a screenshot. The person can also guess first, so the result says whether the guess was right.

Short terms:

- **Option rows**: one row per option letter. Each row has a guess button (the letter), and a text field for the option's text.
- **Guess**: the option the person picks before solving. It is optional.
- **Session**: a named workspace on the server that keeps this tool's inputs and results for the signed-in account.

## Where it is reached

- **Navigation board**: the Test yourself category, group "Tools", item "Solve an MCQ" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL**:
  - `/test-yourself/solve-mcq` (the only page route; sub-paths are passed to the same page).
- **Redirects from old addresses** (permanent, in `webui/next.config.ts`):
  - `/practice/solve-mcq` and `/practice/solve-mcq/...` go to `/test-yourself/solve-mcq`.
- **Page title**: "Solve an MCQ | Test yourself" (`webui/src/app/(authenticated)/test-yourself/solve-mcq/page.tsx`).

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs**: None.
- **Modes**: None. The page opens on the session list, then shows the form and result for the chosen session.
- **Shared design and data**: uses the same Testing Portal form shell, draft hook and session wrapper as the MCQ Generator. Its data is separate. The "Ask AI again" button inside the MCQ Generator calls this app's solver action, but stores nothing (see `../mcqs/architecture.md`).

## Access

- The section layout (`webui/src/app/(authenticated)/test-yourself/layout.tsx`) calls `validateIdentity()`. A person who is not signed in is stopped there.
- The model must be configured for the person. Otherwise the person sees: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."
- Rate limit: 30 AI calls per person per minute by default (`AI_CALLS_PER_MINUTE` can change it). Over the limit: "You have made many AI requests in a short time. Wait a minute and try again."

## Exits and outcomes

- **Solve the Question**: runs the solver. Result appears on the right (desktop) or on the result page (phone).
- **Regenerate** (in the result actions): runs the solver again with the current inputs.
- **Next question** (two taps: "Next question", then "Clear and start new"): clears the question, the options, the guess and the screenshot, and the result.
- **Reset to defaults** (draft control, two taps): same reset of the form and result.
- **Clear this MCQ solve** (inside a session, two taps): removes the saved draft for this session only.
- **Copy** and **Download**: copy or download the solution as Markdown (`mcq-solution.md`).

## Open questions

- The code does not set an explicit retention time for the saved session data (see `data.md`).
- Nothing was run in a browser. Screen text and behaviour were read from the source files.
- The screenshot file type is limited by the file picker (`image/png`, `image/jpeg`, `image/webp`), but the server check only requires a type starting with `image/`. Not tested for other image types.
- Layout at phone widths was read from class names only.

## Index

- [architecture.md](architecture.md): parts of the app, request path, AI call.
- [flow.md](flow.md): the pages in order, with the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the saved records and their fields.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related apps: [MCQ Generator](../mcqs/README.md), [Performance Grader](../performance-grader/README.md), [Expert Answer](../expert-answer/README.md).

# Expert Answer (`expert-answer`)

## Summary

Expert Answer takes one hard question and writes a model answer, as a subject-matter expert would give it in an interview or an exam. The answer comes with the key concepts it covers and up to three questions an interviewer or teacher would likely ask next. The person can press one of those follow-up questions to ask it. Each answer is kept in a list of past results, so an earlier answer can be reopened.

Short terms:

- **Key concepts**: the main ideas the answer covers, shown in a folded list.
- **Follow-up questions** ("They might ask next"): likely next questions, which can be asked in one press.
- **Past results**: the last 20 answers, newest first, each with the question as its label.
- **Session**: a named workspace on the server that keeps this tool's inputs and results for the signed-in account.

## Where it is reached

- **Navigation board**: the Test yourself category, group "Tools", item "Expert Answer" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL**:
  - `/test-yourself/expert-answer` (the only page route; sub-paths are passed to the same page).
- **Redirects from old addresses** (permanent, in `webui/next.config.ts`):
  - `/practice/expert-answer` and `/practice/expert-answer/...` go to `/test-yourself/expert-answer`.
- **Page title**: "Expert Answer | Test yourself" (`webui/src/app/(authenticated)/test-yourself/expert-answer/page.tsx`).

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs**: None.
- **Modes**: None. The page opens on the session list, then the form and the answer.
- **Past results**: a list inside the app, not a separate app. Its history is stored separately from the draft.
- **Shared design and data**: uses the same Testing Portal shell, draft hook, history hook and session wrapper as the other Testing Portal tools. Its data is separate from them.

## Access

- The section layout (`webui/src/app/(authenticated)/test-yourself/layout.tsx`) calls `validateIdentity()`. A person who is not signed in is stopped there.
- The model must be configured for the person. Otherwise: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."
- Rate limit: 30 AI calls per person per minute by default (`AI_CALLS_PER_MINUTE` can change it). Over the limit: "You have made many AI requests in a short time. Wait a minute and try again."

## Exits and outcomes

- **Generate Answer**: runs the expert answer. Result on the right (desktop) or on the result page (phone).
- **A follow-up question**: replaces the question in the form and asks it at once. The previous answer stays in Past results.
- **Regenerate** (in the result actions): runs the answer again with the current inputs.
- **Open** (a past result): reopens its question, options and answer, and shows the answer page on a phone.
- **Clear history** (two taps within 4 seconds): deletes every past result.
- **Reset to defaults** (draft control, two taps): restores the form defaults and clears the current answer. Past results stay.
- **Clear saved draft** (two taps): removes the saved draft.
- **Copy** and **Download**: copy or download the answer as Markdown (`expert-answer.md`).

## Open questions

- Reset to defaults clears the current answer but not Past results. This is how the code reads, not tested.
- Nothing was run in a browser. Screen text and behaviour were read from the source files.
- The answer text is shown as Markdown; how headings and lists look at phone widths was read from code, not seen.

## Index

- [architecture.md](architecture.md): parts of the app, request path, AI call.
- [flow.md](flow.md): the pages in order, with the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the saved records and their fields.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related apps: [MCQ Generator](../mcqs/README.md), [Theoretical Questions](../theoretical-questions/README.md), [Solve an MCQ](../solve-an-mcq/README.md).

# Key Points: requirements

Status meanings: Built (the code does it and the read confirmed it), Partial (part of it is in the code), Not built (asked for but absent), Unknown (could not be confirmed by reading).

## Functional requirements

- KEY-POINTS-FR-01: The person can get a summary and a list of six to ten main points for a topic, in learning order. Status: Built. Acceptance: "Show main points" shows "Summary" and the "Main points" list. Source: `key-points/actions/key-points.ts` (`keyPointsAction`), `explainer/lib/prompts.ts`, `explainer/lib/schemas.ts`.
- KEY-POINTS-FR-02: The detailed explanation of a point is made only when the person opens it. Status: Built. Acceptance: opening a point shows "Explaining {concept}…" and no detail is requested before that. Source: `KeyPointsResult.tsx` (`onExpand`), `key-points/actions/key-points.ts` (`keyPointsDetailAction`).
- KEY-POINTS-FR-03: Each detail has a detailed explanation and a practical example. Status: Built. Acceptance: an opened point shows its explanation and a "Practical example" callout. Source: `explainer/lib/schemas.ts` (`roadmapDetailOutput`), `KeyPointsResult.tsx`.
- KEY-POINTS-FR-04: A point's detail that fails shows the message on that point and offers "Try again". Status: Built. Acceptance: a failed detail shows the message with role "alert" and the other points are unchanged. Source: `KeyPointsPage.tsx` (`pointErrors`), `KeyPointsResult.tsx`.
- KEY-POINTS-FR-05: The person can tick "I get this" on a point, and see progress. Status: Built. Acceptance: the "Points understood" bar grows and the point moves to "Understood ({n})". Source: `KeyPointsPage.tsx` (`onToggleUnderstood`), `key-points/lib/roadmap.ts` (`roadmapProgress`, `splitByUnderstood`).
- KEY-POINTS-FR-06: "Next up" names the first point not yet ticked, and "Go to it" or "Explain next" opens it. Status: Built. Acceptance: with points still open, the "Next up" row shows the first open concept. Source: `KeyPointsResult.tsx` (`goToNext`), `roadmapProgress`.
- KEY-POINTS-FR-07: When every point is ticked, the app says so and suggests a new topic or a regenerate. Status: Built. Acceptance: "You have the whole map" appears. Source: `KeyPointsResult.tsx`.
- KEY-POINTS-FR-08: Replacing a map that has explanations or ticks asks first. Status: Built. Acceptance: the confirm 'Replace the points for "{topic}"? Its explanations and ticks will be lost.' appears; Cancel keeps the map. Source: `KeyPointsPage.tsx` (`onGenerate`).
- KEY-POINTS-FR-09: A stale detail is not attached to a different map or point. Status: Built. Acceptance: starting a new map while a detail loads drops that detail. Source: `KeyPointsPage.tsx` (merge in `onExpand`).
- KEY-POINTS-FR-10: Random explanation style is resolved to one real style before the request, and the chosen style is saved. Status: Built. Acceptance: the saved map's "explanation_style" is not "random". Source: `key-points/actions/key-points.ts` (`resolveChoice`), `lib/random-choice.ts`.
- KEY-POINTS-FR-11: The map can be copied or downloaded as Markdown, with any opened details. Status: Built. Acceptance: "Copy" puts "## Summary" and "## Main points" text on the clipboard. Source: `key-points/lib/roadmap.ts` (`roadmapToMarkdown`), `KeyPointsResult.tsx` (`getText`). The clipboard itself was not run.
- KEY-POINTS-FR-12: An example topic fills the topic field and sends nothing. Status: Built. Acceptance: tapping "How vaccines work" fills the field; the result is unchanged. Source: `KeyPointsPage.tsx` (`EXAMPLE_TOPICS`).
- KEY-POINTS-FR-13: Older one-shot drafts are ignored. Status: Built. Acceptance: a saved value without the map shape shows the empty state. Source: `key-points/lib/roadmap.ts` (`isRoadmapState`).
- KEY-POINTS-FR-14: Sessions of this tool can be opened from the shared session list. Status: Built. Acceptance: the page shows the session picker labelled "key points". Source: `key-points/page.tsx` (`ToolSessions`). The picker's own behaviour was not read.
- KEY-POINTS-FR-15: The old address redirects to this app. Status: Built. Acceptance: `/learning/key-points` opens `/learn/key-points`. Source: `webui/next.config.ts`.

## Non-functional requirements

- KEY-POINTS-NF-01 (security): the server actions do not call `validateIdentity()` in the files read; only the Learn layout checks identity. Status: Partial. Acceptance: a request made without a session is refused. Source: `key-points/actions/key-points.ts`, `learn/layout.tsx`. To confirm: whether the layout check covers the action calls. Other apps in this folder call `validateIdentity()` inside their actions.
- KEY-POINTS-NF-02 (privacy): the form note says the topic and settings go to an AI model; the result note says the same for each point. Status: Built. Acceptance: "AI-generated. Your topic and settings are sent to an AI model." is visible under the form. Source: `KeyPointsPage.tsx`, `KeyPointsResult.tsx`.
- KEY-POINTS-NF-03 (accessibility): the loading and error lines use live regions; the tick button reports its pressed state; the expand button reports its open state. Status: Built. Acceptance: inspect with a screen reader. Source: `KeyPointsResult.tsx`. Not run with a screen reader.
- KEY-POINTS-NF-04 (performance): the first pass and each detail are separate requests, so the map shows before the details. Status: Built. Acceptance: the map appears before any detail is requested. Source: `KeyPointsPage.tsx`.
- KEY-POINTS-NF-05 (reliability): a failed request keeps the last map on screen. Status: Built. Acceptance: a failed "Show main points" leaves the old map visible. Source: `KeyPointsPage.tsx` (`onGenerate`, `catch`).

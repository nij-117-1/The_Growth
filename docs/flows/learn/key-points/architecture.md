# Key Points: architecture

## The parts

Page (`webui/src/app/(authenticated)/learn/key-points/page.tsx`): a server component. It sets the metadata, the page title, and wraps the client page in the shared session list with the tool id `learning.key-points` (label "key points", with a picker).

Client page (`webui/src/features/learning/key-points/components/KeyPointsPage.tsx`): the form, the two-pass logic, the expand and tick handlers, and the empty state. It keeps the saved map in the persisted-form hook and keeps per-point errors and the "expanding" list in state.

Result (`components/KeyPointsResult.tsx`): the summary card, the progress bar, the "Next up" pointer, the list of open points, the folded list of ticked points, and the result toolbar (Copy, Download, Regenerate).

Server actions (`webui/src/features/learning/key-points/actions/key-points.ts`, `"use server"`):

- `keyPointsAction`: the first pass. Returns the summary and the list of main points.
- `keyPointsDetailAction`: the second pass. Returns the detailed explanation and the practical example for one point.

Libraries (`webui/src/features/learning/key-points/lib/`):

- `roadmap.ts`: checks that a saved value has the map shape (older one-shot drafts are ignored), counts progress, splits the points into open and ticked, and builds the Markdown copy.
- `roadmap.test.ts`: tests for those pure functions.

Types (`webui/src/features/learning/key-points/types.ts`): the saved map, which adds the "I get this" tick to each point.

Shared explainer parts (`webui/src/features/learning/explainer/`), used here:

- `lib/prompts.ts`: the two instruction texts (`ATOZ_ROADMAP_POINTS_INSTRUCTIONS`, `ATOZ_ROADMAP_DETAIL_INSTRUCTIONS`).
- `lib/schemas.ts`: the two output shapes (`roadmapPointsOutput`, `roadmapDetailOutput`).
- `lib/run.ts`: `runExplainerStep` (one model call that must return one tool call) and `toActionResult` (turns an error into a message).
- `lib/options.ts`: the expertise choices and the explanation-style choices.
- `types/index.ts`: the request schemas (`AtoZRequestSchema`, `RoadmapDetailRequestSchema`).
- `components/ExplainerPageShell.tsx`, `DraftStatus.tsx`, `FormActions.tsx`, `ResultActions.tsx`, `fields.tsx`: the page shell, the draft status, the form actions, the result toolbar and the form fields.
- `hooks/usePersistedForm.ts`: keeps the form and the saved map in local storage.

Shared other parts: `features/ai/lib/llm` (`getLlmForCurrentUser`), `lib/random-choice` (`resolveChoice` turns Random into one style), `features/sessions/components/tool-sessions` (`trackSessionWork`, `isSessionWorkActive`).

## Server and browser split, and why it matters

- The model is called only on the server. The browser sends the topic, the level, and the style, and for a detail request the concept and its main point.
- The saved map lives in the browser (local storage, or in the person's session when one is open). The server keeps nothing between calls.
- The expand request sends the concept and its point, not the whole map. A merge step checks that the map is still the same topic and the same concept before it attaches the detail. If the person has started a new map meanwhile, the detail is dropped rather than put on the wrong point.

## Request paths

Show main points:

```
Browser: "Show main points" → (if a map with progress exists, confirm the replacement) → keyPointsAction(values)
Server:  parse the request → resolve Random to one style → light-tier model call → return summary and points
Browser: save the map with no details and no ticks → show the result
```

Explain one point:

```
Browser: "Explain" on a point → keyPointsDetailAction(topic, level, style, concept, main point)
Server:  parse the request → model call (default tier) → return detailed explanation and practical example
Browser: merge the detail into the saved map at that index, if it is still the same point → show it
```

Tick a point: local only. The browser changes the point's "understood" flag and saves the map. No request is sent.

## Connections to other apps

- The Learn category lists it with the other Learn apps. No shared data with other apps was found in the files read.
- The explainer components and prompts are shared with other explainer-style tools in the same feature folder. Changing them changes those tools too.

## AI and external calls

What runs on the server:

- The first pass: one model call at the light tier. Its output is a summary (two or three sentences) and a list of six to ten main points, in learning order.
- The second pass: one model call at the default tier. Its output is a detailed explanation (about 300 to 400 words, in Markdown) and one practical example.

What user data is sent to the model:

- First pass: the topic, the expertise level, and the explanation style (Random is resolved to one style first).
- Second pass: the topic, the level, the style, the point's name, and its main point sentence.

What comes back: validated text for the summary, each point, the detail and the example. An empty or invalid answer is an error.

What the person sees on failure: an error line under the form ("Show main points" flow) or under the point that failed ("Try again" on the point). The server message is shown when it is readable. Otherwise the text is "Could not reach the server. Please try again." (for network errors) or "Something went wrong. Please try again." (`lib/run.ts`). The map stays on screen.

eu-compliance-review applies: the topic and settings are personal data when they describe the person's learning, and they are sent to an AI model. The notice "AI-generated. Your topic and settings are sent to an AI model." is shown under the form, and "AI-generated, so check anything important. Explain sends that point to the model." under the result.

## Open questions

- The two server actions do not call `validateIdentity()` in the file read. Whether the layout check covers them fully was not traced.
- The AI rate limit (`aiCallLimiter`) applies through `getLlmForCurrentUser`, as in the other AI apps. It was not read for this app.

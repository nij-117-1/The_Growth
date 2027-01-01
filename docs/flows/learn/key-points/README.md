# Key Points

## Summary

Key Points shows the main points of a topic first, as a short list in learning order, and explains a point only when the person asks for it. The first request returns a summary and six to ten main points, one sentence each. Each point has an "Explain" button. Tapping it asks the model for a detailed explanation and one practical example for that point only. The person can tick "I get this" on each point; the ticked points move into a group at the bottom, and a "Next up" pointer names the first point not yet ticked.

The browser tab title is "Key Points | Learning". The page heading is "Key Points". The description on the page is "Grasp the core of a topic fast. Read the main points, explain only the ones you need, and tick off what you know."

Glossary used in this app:

- **Main point (concept):** one item of the list, with its name (concept) and one sentence (main point).
- **Detail:** the explanation and practical example for one point. Made only on request, and kept with the saved map.
- **"I get this":** the person's own tick. It changes only the list and makes no model call.
- **Session:** the app's saved tool sessions list, shared with other tools (see the shell in `data.md`).

## Where it is reached

- Navigation board: category Learn, section "Start here", as "Key Points". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- URL: `/learn/key-points`. Page file: `webui/src/app/(authenticated)/learn/key-points/page.tsx`.
- Old address: `/learning/key-points` and everything under it redirect permanently to `/learn/key-points` (`webui/next.config.ts`).
- Links in: the Learn category navigation. Other links to this page were not checked.
- Links out: none from the page itself.

## Sub-apps, tabs, and modes

This app has no tabs and no modes. It is one page with a form and a result. It is wrapped in the shared session list (`ToolSessions`, tool id `learning.key-points`, with a picker), so saved sessions can be opened from that list. Sessions share this app's design and data.

## Access

- The route is a server component that renders the client page inside `ToolSessions`. The layout under `learn/` checks identity before the page renders.
- The two server actions (`keyPointsAction`, `keyPointsDetailAction`) run through `toActionResult`. The code does not call `validateIdentity()` inside them. The layout's identity check is the only gate in the files read. This is an open question (see below).

## Exits and outcomes

- "Show main points" builds the map. "Regenerate" (in the result toolbar) builds a new map for the same form values.
- "Explain next" or "Go to it" jumps to the first point not yet ticked, and opens it.
- Copy and Download on the result toolbar copy or download the map as Markdown (`roadmapToMarkdown`).
- The "Points understood" bar and the "You have the whole map" message show when every point is ticked.

## Open questions

- The server actions do not call `validateIdentity()` in the file read. The layout calls it for the section. Whether that is enough for every route was not traced further.
- The session list's own wording was not read.
- Download file name for the result was not read.
- Layout at phone widths was not run in a browser.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI calls.
- [flow.md](flow.md): the page, its steps, and its on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Study Plan](../study-plan/README.md), [Adaptive Tutor](../adaptive-tutor/README.md), [Maps & Skills](../maps-and-skills/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).

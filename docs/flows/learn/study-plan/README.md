# Study Plan

## Summary

Study Plan turns a goal into an ordered roadmap: main points, subpoints under them, and a "Done when" milestone for each main point. The person ticks points off, sees a progress bar, and always has an "Up next" step. The same page has two more tabs: Daily Plan (one study session for the time available today) and What To Do Now (one to three actions to start with).

The browser tab title is "Plan". The heading on the Roadmaps tab is "Learning Roadmap". The app calls an AI model only when the person presses a generate button, a Daily Plan button, or "Get next actions". Roadmaps belong to the active master subject (the top-level subject chosen on the Learn page).

Glossary used in this app:

- **Master subject:** the broad field the person chose on the Learn page. Roadmaps are saved under one master subject and hidden when another is active.
- **Main point:** a top-level step of a roadmap, for example "Design basics".
- **Subpoint:** a step under a main point, or under another subpoint. Up to 200 points (all depths together) fit in one roadmap (`MAX_ROADMAP_NODES`).
- **Milestone, or "Done when":** one sentence that names the project or test that shows a main point is mastered. Written by the model when subpoints are generated.
- **Persona:** the expert voice the model is asked to adopt. Written once per roadmap and shown under "How the AI was asked to write this roadmap".

## Where it is reached

- Navigation board: category Learn, section "Start here", as "Study Plan". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- URLs:
  - `/learn/roadmap`: the Plan page with three tabs. The tab is set by `?tool=`. Without it the first tab, Roadmaps, opens.
  - `/learn/roadmap/[id]`: one roadmap, in a list view or a mind map view.
- Page files: `webui/src/app/(authenticated)/learn/roadmap/page.tsx` and `webui/src/app/(authenticated)/learn/roadmap/[id]/page.tsx`. Loading files sit beside each page.
- Old address: `/learning/roadmap` and everything under it redirect permanently to `/learn/roadmap` (`webui/next.config.ts`, the rule for `/learning/roadmap/:path*`).
- Tab addresses: `/learn/roadmap?tool=daily-plan` and `/learn/roadmap?tool=now` are listed in the alias table `FOLDED_APPS` in `app-categories.ts`. The navigation shows the parent app for them. The tab still opens from the query.
- Links in: the "Up next" card and each roadmap card on the Roadmaps tab; the "Open roadmap" link on each card; the Learn hub.
- Links out: the "Go to it" and "Open roadmap" links go to `/learn/roadmap/[id]`. After a roadmap is created the person goes to `/learn/roadmap/[new id]`. After a roadmap is deleted the person goes back to `/learn/roadmap`.

## Sub-apps, tabs, and modes

- **Roadmaps** (tab, default, `?tool=roadmaps`): the list of the person's roadmaps, a search box, the "Create Roadmap" dialog and the delete confirmation. Shares the parent's stored roadmaps and design.
- **Roadmap detail** (`/learn/roadmap/[id]`, not a tab): one roadmap. Two views share the same data:
  - **List** (default): main points with their subpoints.
  - **Mind map**: a node diagram with a side panel for one point. The view choice is kept in this browser under the key `roadmap-view`. Shares the roadmap data.
- **Daily Plan** (tab, `?tool=daily-plan`): plans one study session from a topic, a time and a level. Its code is in `webui/src/features/learning/guides/components/pages/DailyPlanPage.tsx`. It does not read or write roadmaps. The form is kept in this browser only, under the key `learning.guides.daily-plan.v1`. Shares the tool layout with other guides, not the data.
- **What To Do Now** (tab, `?tool=now`): goals and a situation in, one to three actions out. It reads up to five "next open" lines from the roadmaps and keeps its own draft for each master subject. Shares the roadmap reading, not the store. Code: `webui/src/features/learning/what-to-do-now/`.

## Access

- The Plan page and the roadmap detail page are server components. They call `listRoadmapsAction()` and `getRoadmapAction(id)` from `webui/src/features/learning/roadmap/actions/crud.ts`.
- Every roadmap action calls `validateIdentity()` first (`webui/src/features/identity/lib/auth-guard`). Then it reads the active master subject with `getMasterSubjectScope`.
- A roadmap is visible only to its owner and only while its master subject is active. Otherwise the detail page shows the Next.js not-found page (`notFound()` in `roadmap/[id]/page.tsx`).
- Save and delete refuse another person's roadmap. The save action says "You are not allowed to modify this roadmap."
- The AI actions (`generateRoadmapAction`, `expandTopicAction`, `expandNodeAction`, `dailyPlanAction`, `getNextActions`) also call `validateIdentity()` or `getCurrentIdentity()` first.

## Exits and outcomes

- "All roadmaps" (detail page) goes to `/learn/roadmap`.
- "Open roadmap" on a card goes to `/learn/roadmap/[id]`.
- "Create Roadmap" (in the dialog) saves the roadmap and opens it.
- Delete roadmap, confirmed, returns to `/learn/roadmap`.
- Switching the master subject while a roadmap is open goes back to `/learn/roadmap` (`router.replace`).
- "Copy as Markdown" copies the roadmap to the clipboard as a nested checklist. It saves nothing.
- "Get next actions" and "Generate Daily Plan" replace the last result on their own tab. Nothing on the roadmap changes.

## Open questions

- The Daily Plan result panel (`guides/components/results/DailyPlanResult`) was not read, so its on-screen text is not listed here.
- The desktop mind map (`mindmap/RoadmapMindMap.tsx`) was read only in part. Its canvas labels were not catalogued.
- The phone mind map (`mindmap/MindMapPhone.tsx`) was read for its labels. Its layout was not run in a browser.
- The AI prompts were read from code. No model output was run.
- The tab names are read from `PlanHubPage.tsx`. The browser's own tab strip behaviour on phones was not run.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI calls.
- [flow.md](flow.md): the pages, their steps, and their on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Adaptive Tutor](../adaptive-tutor/README.md), [Course Builder](../course-builder/README.md), [Maps & Skills](../maps-and-skills/README.md), [Topic of the Day](../topic-of-the-day/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).

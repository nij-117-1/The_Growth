# Maps & Skills

## Summary

Maps & Skills helps the person break a subject into parts in two ways.

- **Knowledge Maps:** a map grows from one origin point. The person writes what they know about a point, and the app adds branches from that text. Each point can be explained by a tutor, broken into subpoints, given notes, summarised, merged, moved or pruned. The map explains a topic; its points are never tasks, projects or quizzes.
- **Skill Trees:** a domain is broken into levels in order, from where the person is to where they want to be. Each level lists root skills to tick off, a proof of mastery and an unlock condition. Progress updates in text can be logged against the tree.

Both live on one hub page, as two tabs. The page title is "Maps & Skills". The browser tab title for a map is "{subject} | Knowledge Map". The list tab is "Knowledge Maps"; the second tab is "Skill Trees".

Glossary used in this app:

- **Point (node):** one box on a map. Its title is required. Its notes are the person's own words. Its reference text (summary) comes from an AI suggestion or an import and is kept apart from the notes.
- **Yours and to explore:** a point is "yours" when the person wrote notes on it or added it by hand. A point from an AI suggestion or an import with no notes is "not yet explored" (shown dashed).
- **Crux:** a point the person pins as the one the rest depends on.
- **Tutor guide:** a short instruction written once for each map and added to every AI call about that map.
- **Root skill:** a skill listed under a level of a skill tree.

## Where it is reached

- Navigation board: category Learn, section "Start here", as "Maps & Skills". Source: `webui/src/features/navigation/lib/app-categories.ts` (the category lists `/learn/knowledge-map` as "Maps & Skills").
- URLs:
  - `/learn/knowledge-map`: the hub with two tabs. The Knowledge Maps tab is the default.
  - `/learn/knowledge-map?tool=skills`: opens the Skill Trees tab. The navigation registry's alias table (`FOLDED_APPS`) shows the parent for this address.
  - `/learn/knowledge-map/[id]`: one knowledge map, in a map view or an outline view.
- Page files: `webui/src/app/(authenticated)/learn/knowledge-map/page.tsx`, `.../knowledge-map/[id]/page.tsx`. Loading files sit beside each.
- Skill tree pages (linked from the Skill Trees tab, not tabs of this page): `/learn/skill-architect/new` (create) and `/learn/skill-architect/[id]` (one tree). Their own page files are under `webui/src/app/(authenticated)/learn/skill-architect/`.
- Old addresses, from `webui/next.config.ts`: `/learning/knowledge-map/:path*` redirects permanently to `/learn/knowledge-map/:path*`. From `webui/src/features/navigation/lib/app-categories.ts`: `/learning/knowledge-map?tool=skills` maps to `/learn/knowledge-map`.
- Links in: the Learn category. Topic of the Day, How to Be 1% and the Explainer have "Map this" buttons that open a map from their content (`lib/sources.ts`, described in the code's notes; the buttons were not read on those pages).
- Links out: the Manage tab links to the Tutor (`/chat/agents?agent=builtin-explainer`), How to Be 1% (`/learn/how-to-be-1-percent?field=…`), Topic of the Day (`/learn/topic-of-the-day?add=…`) and Memory quiz (`/remember/memory-quiz?topic=…`). The hub's intro text links to the Tutor, How to Be 1% and Topic of the Day.

## Sub-apps, tabs, and modes

- **Knowledge Maps** (tab, default, `?tool=` not set): a list of the person's maps with progress, a "New map" form, an import area, and a delete confirmation. Shares the hub design and the map data.
- **Skill Trees** (tab, `?tool=skills`): a list of skill trees, with "New skill tree", delete confirmation and a progress line per tree. Shares the hub design. Its data is separate (see `data.md`).
- **Map view** (inside one map, default): the map as a canvas of boxes and branches. Toggled by the "View" control with the lower-case values "map" and "outline" (shown capitalised by the page's style).
- **Outline view** (inside one map): the same points as an indented list (`OutlineView.tsx`, "Map outline").
- **Point panel** (inside one map): a side panel (or a sheet on phones) for the selected point, with four tabs: **Tutor** (chat, value `ask`), **Subpoints** (value `branches`), **My notes** (value `notes`) and **Manage** (value `actions`). The brief names three; the fourth, Manage, is in the code.
- **Selection panel** (inside one map): appears when several points are selected. It asks the tutor about them together (up to 12 points) or groups them.
- **Map overview sheet** (inside one map): title and tutor guide, groups, and the map's summary.
- **Skill tree create and detail** (`/learn/skill-architect/…`): the form and the progress view of one tree.

## Access

- Both hub tabs are rendered by one server page. It calls `listMapsAction()` and `listTreesAction()` after the layout's identity check.
- Every map action (`createMapAction`, `saveMapAction`, `deleteMapAction`, `getMapAction`, `listMapsAction`) checks identity on the server and scopes the map to the active master subject through `inMasterSubjectScope`. Maps from another subject are "not found".
- The map page returns not found (`notFound()`) when the map is not in the person's active subject (`knowledge-map/[id]/page.tsx`).
- AI actions (`suggestBranchesAction`, `askAction`, `mapGuideAction`, `synthesiseBranchAction`, `expandKnowledgeNodeAction`) are run for the signed-in person and use that person's model profile.
- Skill tree actions (`listTreesAction` and the others in `skill-architect/actions/`) are scoped by owner and master subject.

## Exits and outcomes

- Opening a map from the list goes to `/learn/knowledge-map/[id]`.
- The "Map this" buttons on other pages open a new map with their content (an import).
- "Show only this branch" filters the map to one branch. "Back to the outline" and the map view buttons move between views.
- "Delete this branch" and "Delete map" remove content after a confirmation. Moves, merges, prunes and deletes can be undone for a few seconds.
- "Copy branch" and "Download" on the Manage tab copy or download the branch as Markdown.
- In a skill tree, "Copy checklist" copies the tree as Markdown, and delete returns to the hub.

## Open questions

- The map canvas (the mind map drawing) and its drag and group behaviour were read only from their controls. Their layout at phone and desktop widths was not run in a browser.
- The Skill Tree progress panel (`SkillProgressPanel.tsx`, about 400 lines) was read only for its headings. Its full text was not catalogued.
- The import dialog's option list and the "Map this" buttons on the source pages were not read in full.
- The editor's save and conflict messages were read from the editor's JSX. The retry and undo timings were read from the hook comments only.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the AI calls.
- [flow.md](flow.md): the hub, the map editor, the point panel and the skill tree pages, with their on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the stored records and their fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Key Points](../key-points/README.md), [Adaptive Tutor](../adaptive-tutor/README.md), [How to Be 1%](../how-to-be-1-percent/README.md), [Topic of the Day](../topic-of-the-day/README.md), [Study Plan](../study-plan/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).

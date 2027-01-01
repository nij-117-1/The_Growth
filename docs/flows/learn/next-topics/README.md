# Next Topics

Next Topics helps the learner decide what to study next. It has two questions on one page: **What next?** keeps a short list of topics to study, and **Break down a topic** turns one topic (or what the learner has finished in their roadmaps) into ordered pieces to study.

## Summary

- **What next?** asks the AI model for two or three new topics, each with a reason, based on a broader area, a specific interest, what the learner already knows, and a level. The learner keeps the ones they want; kept topics go on a saved list that can be ticked off, searched, edited, and removed.
- **Break down a topic** asks the AI model for an ordered list of subtopics for a subject and a level, using what the learner has finished in their roadmaps. Ticked subtopics can be added to the saved list.
- Nothing is saved until the learner presses a keep or add button.

## Where it is reached

- Navigation: the Learn category, listed as **Next Topics** in [docs/APP_CATALOGUE.md](../../../APP_CATALOGUE.md) under "Learn (15)", in the **Tools** group.
- URLs:
  - `/learn/topic-suggestions`: the page (page file `webui/src/app/(authenticated)/learn/topic-suggestions/page.tsx`). The page title is "Next Topics".
  - `/learn/topic-suggestions?tool=subtopics`: opens the **Break down a topic** tab (the tab is set by the `tool` query value, as the feature README describes).
  - `/learn/topic-suggestions/new`: redirects to `/learn/topic-suggestions`; suggesting now happens on the list page (page file `webui/src/app/(authenticated)/learn/topic-suggestions/new/page.tsx`).
- Redirects from old addresses: `/learning/next-topic-suggestor` redirects to `/learn/topic-suggestions` (from `webui/src/features/navigation/lib/app-categories.ts`).

## Sub-apps, tabs, and modes

- **What next?** (tab, value `suggestions`): the generator form, the suggestion review, and the saved list. Shares the page's saved list.
- **Break down a topic** (tab, value `subtopics`): the subtopic form and results. Uses the finished roadmap items as input; it keeps no list of its own, and adds to the same saved list.

## Access

- The Learn layout calls `validateIdentity` before any Learn page renders.
- The page calls `getCurrentIdentity` and reads the learner's current master subject before it loads the saved list and the roadmaps.
- Every action in `webui/src/features/learning/topic-suggestions/actions.ts` and `webui/src/features/learning/subtopic-lister/actions.ts` reads the signed-in user's identity on the server.

## Exits and outcomes

- **Study the next one, break it down, or tick it off:** the list's actions (see [flow.md](flow.md)).
- **Hand-offs** (links that fill another tool's form; nothing is generated or saved until the person presses a button in that tool):
  - `?tool=subtopics&topic=X` fills the breakdown form.
  - `/learn/pareto-topics/new?field=X` fills the 80/20 field (see [80/20 Topics](../80-20-topics/README.md)).
  - `/learn/topic-of-the-day?add=X` opens the add dialog (the Topic of the Day app; its folder is not written yet).
- Roadmaps: finished items come from the [Study Plan](../study-plan/README.md) app's roadmaps.

## Open questions

- The hand-off button labels (`TARGETS` in `TopicHandoffs.tsx`) were not read in full.
- The subtopic form's draft storage was not read; only the generator's draft key is confirmed.
- The constant `HISTORY_LIMIT` (2,000 characters) caps the text of previous suggestions sent to the model; the full use was read only in part.

## Pages not in the catalogue

- **Learning Tools** `/learn/tools` (`webui/src/app/(authenticated)/learn/tools/page.tsx`): a directory of every Learn tool, with the title "Learning Tools" and the description "Every Learn tool in one directory: plan, learn, choose what is next, remember, and build." It is not in [docs/APP_CATALOGUE.md](../../../APP_CATALOGUE.md), so it has no folder of its own. Its notes are in [platform pages](../../shared/platform-pages-a/README.md).

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the request path.
- [flow.md](flow.md): the page, its two tabs, its states, and its actions.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): the saved list, the draft, and the fields.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.
- Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).

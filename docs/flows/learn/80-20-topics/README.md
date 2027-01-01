# 80/20 Topics

80/20 Topics helps a learner new to a field find the few topics that cover most of the day-to-day work in it. The learner names a field and a goal; the AI model returns a short list of core topics, each with why it matters, key ideas, a rough share of the work, and what can wait.

## Summary

- The learner names a **Field or subject**, a **Level to achieve** (beginner, intermediate, or advanced, or their own words), and **Your goal**, and may add **Instructions (optional)**.
- The AI model returns core topics, a list of areas to skip for now, and a coach note. The list is saved as soon as the topics come back.
- The learner ticks the topics they will learn. The page shows how much of the work the ticked topics cover.
- Lists can be edited, found again for more topics, copied or downloaded as Markdown, and deleted.

## Where it is reached

- Navigation: the Learn category, listed as **80/20 Topics** in [docs/APP_CATALOGUE.md](../../../APP_CATALOGUE.md) under "Learn (15)", in the **Tools** group.
- URLs:
  - `/learn/pareto-topics`: all saved lists (page file `webui/src/app/(authenticated)/learn/pareto-topics/page.tsx`).
  - `/learn/pareto-topics/new`: the new-list form (page file `.../pareto-topics/new/page.tsx`). It accepts `?field=<name>` to fill the field (used by a hand-off from [Next Topics](../next-topics/README.md)).
  - `/learn/pareto-topics/[id]`: one list (page file `.../pareto-topics/[id]/page.tsx`). An unknown id shows "List not found".
- Redirects from old addresses: none found in the code read.

## Sub-apps, tabs, and modes

- None. There are no tabs. The new-list form and the list detail are separate pages, and the list detail has an **Edit details** view inside it.
- **Copy as Markdown** and **Download** are export controls on a list (not separate apps).

## Access

- The Learn layout calls `validateIdentity` before any Learn page renders.
- The list page and each list action read the signed-in identity and the current master subject on the server. The list page shows "Choose a master subject to see its topic lists." when no subject is chosen.

## Exits and outcomes

- **Go to Learning** (shown on the list page when no subject is chosen) goes to `/learn`.
- **All topic lists** (from a list that is not found, or from the detail page) goes to `/learn/pareto-topics`.
- **Study daily** (on a list with a kept topic) links to the daily topic for the first kept topic.
- **Copy** and **Copy as Markdown** copy text; **Download** saves a Markdown file. Nothing is sent outside the app for these.

## Open questions

- The target of **Study daily** (`dailyHref` in `ParetoListDetail.tsx`) was not read.
- The new-list form's field placeholder was not read.
- Phone layout and the chip-like level presets were read from the source only.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the request path.
- [flow.md](flow.md): the pages, their states, and their actions.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): the saved list record and its fields.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.
- Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).
- Related: [Next Topics](../next-topics/README.md), which can open this form with a field filled in.

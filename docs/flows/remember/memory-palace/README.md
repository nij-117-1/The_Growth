# Memory Palace

## Summary

The Memory Palace teaches the "method of loci" (place memory). You save a route you know well, such as the way through your flat, and name the places along it (three to twenty stops). To practise, you walk the route: each stop shows one item to picture there. Then you hide the items and type each one back at its place, in order. Each walk is scored and the result is kept on the palace.

Terms:

- **Palace**: a named route with its ordered stops (places).
- **Stop** or **place**: one point on the route.
- **Walk**: one practice round on one palace.
- **Level**: the shared Memory Drills level for the palace drill. It sets how many items the walk uses.

The palace is also a sub-app of [Memory Drills](../memory-drills/README.md), where it appears as "Memory palace". It is one page, so both entries open the same screens.

## Where it is reached

- Navigation: Remember category, "Start here" group, "Memory palace" (`webui/src/features/navigation/lib/app-categories.ts`). Also listed under "Mind Gym" as "Memory palace" (`webui/src/features/navigation/lib/nav-index.ts`).
- Address: `/remember/memory/palace`.
- Old addresses: `/gym/memory/:path*` is a permanent redirect to `/remember/memory/:path*` (`webui/next.config.ts`). So `/gym/memory/palace` goes to this page.

## Sub-apps, tabs, and modes

- **Palace list** (the page with no palace open): your palaces, with "Train" and "Edit" for each. Shares the Memory Drills level and design.
- **Palace form** (opened by "New palace" or "Edit"): name and places. Shares the page.
- **Walk** (opened by "Train · N items"): the walk itself, then the result. Shares the page.
- **Walk result**: marks, score, level change, and save status. Shares the page.

The page has no tabs. The technique box ("How the technique works") is a collapsible section at the top of the list.

## Access

- Sign-in is checked on the server before the page loads and before every save (`validateIdentity()`).
- Palaces are per signed-in user. They are not filtered by master subject, so they appear under every subject. The Memory Drills hub says levels and palaces are shared across all skills.
- The Remember area layout is the same as for Spaced Revision.

## Exits and outcomes

- **Back to Memory Drills** (back link at the top) → `/remember/memory`.
- **Back to my palaces** (after a walk) → the palace list on this page.
- **Walk again** (after a result) → a new walk on the same palace.
- **Edit this palace** (after a result) → the form for that palace.
- Saving a palace returns to the list with "Saved <name>.".

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, connections, AI.
- [flow.md](flow.md): pages, the walk steps, and page specs.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the palace record, its fields, and the lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related: [Memory Drills](../memory-drills/README.md), [Spaced Revision](../spaced-revision/README.md), [Question Bank](../question-bank/README.md).

## Open questions

- The walk size is `2 + level` stops, but never more than the number of places in the palace (from `sizeFor` in `levels.ts`). Confirmed in code only.
- Phone layout was read from class names; not run in a browser.
- The rule that a rename or a changed stop keeps the last walk only when the route is the same is read from `savePalaceAction`; not tested.

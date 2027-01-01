# Memory Drills

## Summary

Memory Drills trains recall with short, timed rounds. You study a set of items (words, digits, people, or a shopping list), hide them, then type back as many as you can. Each finished round is scored, saved to your practice log, and sets your level for that drill. Levels go up when you score 80% or more, down when you score under 50%, and stay the same in between.

The app is a hub with one suggested drill ("Next up") and one card per drill. It also holds the Memory Palace, which is its own app (see [memory-palace](../memory-palace/README.md)).

Terms:

- **Drill**: one exercise with its own level.
- **Level**: a number from 1 to 10 for each drill. It sets how many items you get.
- **Round**: one study, recall, and check cycle.
- **Technique**: the memory method each drill teaches (chunking, linking, place memory).

## Where it is reached

- Navigation: Remember category, "Start here" group, "Memory Drills". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Addresses:
  - `/remember/memory`: the hub.
  - `/remember/memory/words`, `/remember/memory/numbers`, `/remember/memory/names`, `/remember/memory/list`: the four drills (one dynamic page).
  - `/remember/memory/palace`: the Memory Palace (also listed as its own item).
- Old addresses: `/gym/memory/:path*` is a permanent redirect to `/remember/memory/:path*` (`webui/next.config.ts`).
- The palace address appears in two navigation places: the Remember list (as "Memory palace", under "Start here") and the Mind Gym index entry ("Memory palace"). Source: `app-categories.ts` and `nav-index.ts`.

## Sub-apps, tabs, and modes

- **Words** (`/remember/memory/words`): study a word list, then type as many as you can in any order. Shares the parent's levels and data. Purpose: word recall.
- **Numbers** (`/remember/memory/numbers`): study a string of digits, then type them in order. Shares the parent's data.
- **Names and faces** (`/remember/memory/names`): meet several people, each with a face and a feature, then type each name. Shares the parent's data.
- **Shopping list** (`/remember/memory/list`): study a list, then type it back in the same order. Shares the parent's data.
- **Memory palace** (`/remember/memory/palace`): place items along a saved route and walk it. The full app is [Memory Palace](../memory-palace/README.md). Shares the parent's levels; palaces are stored separately.

The drills are one page with five values. The hub page has no tabs.

## Access

- Sign-in is checked on the server (`validateIdentity()`) before any page loads or any round is saved.
- The Remember layout also loads the active master subject. The drills do not filter by subject: levels and palaces are shared across all subjects. The hub says so: "Your levels and palaces are shared across all your skills. They train technique, not subject content."
- The drills do not show the tab bar that the Spaced Revision apps use.

## Exits and outcomes

- From the hub: **Start** on the suggested drill, or a drill card.
- From a drill result: **Again** (same drill, new round), **Start** of the suggested next drill, and the "Now use it on something of yours" box, which adds a question to the Question Bank.
- "Memory Drills" back link returns to the hub.
- "Open review" link (after saving your own item) goes to the Memory Quiz.
- The hub's footer link goes to `/gym/progress` (the progress page, not documented here).

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, connections, AI.
- [flow.md](flow.md): pages, round steps, and page specs.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): practice log entries, saved palaces, and the results list.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related: [Memory Palace](../memory-palace/README.md), [Spaced Revision](../spaced-revision/README.md), [Question Bank](../question-bank/README.md), [Memory Quiz](../memory-quiz/README.md), [architecture of the webui](../../../webui/architecture.md).

## Open questions

- The "Next up" rule was read from `next.ts`: the first drill never tried, otherwise the drill whose last round scored lowest. Not run in the app.
- The hub's footer link target `/gym/progress` was seen in code; that page is outside this document.
- Phone layout was read from class names, not run.
- Whether the hub appears in the dashboard overview was not checked.

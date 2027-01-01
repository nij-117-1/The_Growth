# Resources (Resource Suggestor)

## Summary

Resource Suggestor helps the person find where to start learning a topic. The person says what they already know and what they want to learn, chooses a format and any preferences, and gets a short ordered list of learning resources, a summary of the path and next steps. It comes in two modes, chosen by tabs: **Web search** (it searches the web and lists only links it found) and **AI only** (the AI answers from its own knowledge, and nothing is searched).

The page title is "Resource Suggestor". The browser title is "Resource Suggestor | Learning". The primary button reads "Suggest Resources" (web mode and AI mode use different button text, see `flow.md`).

Glossary used in this app:

- **Background subject:** what the person already knows ("What you already know").
- **Target topic:** what the person wants to learn ("What you want to learn").
- **Web search mode:** the app runs search queries, then the AI picks resources from the search results only. Links that are not in the results are dropped.
- **AI only mode:** the AI lists resources from its own knowledge. Links are not checked.
- **Refinement:** a one-step change to the last list ("More videos", "More free", "Shorter path").
- **Run:** one suggestion. Each run is kept in the browser's history (the last 10).

## Where it is reached

- Navigation board: Learn category, listed as `/learn/resource-suggestor` (`webui/src/features/navigation/lib/app-categories.ts`).
- URL: `/learn/resource-suggestor`. The tabs "Web search" and "AI only" are part of the page, not separate addresses.
- Page file: `webui/src/app/(authenticated)/learn/resource-suggestor/page.tsx`, which renders `ResourceSuggestorPage` from `webui/src/features/learning/resource-suggestor/components/pages/ResourceSuggestorPage.tsx`. Metadata: "Get personalized learning resources, a path summary, and next steps based on your background and goals."
- Old addresses, from `webui/next.config.ts`: `/learning/resource-suggestor/:path*` redirects permanently to `/learn/resource-suggestor/:path*`.
- Links in: the Learn category.
- Links out: the results link to external resources, each opening in a new tab ("(opens in a new tab)"). Web results also have "(opens a web search in a new tab)" for links built from a search.

## Sub-apps, tabs, and modes

- **Search mode tabs** (the two choices in the form, from `SEARCH_MODES`):
  - "Web search": hint "Searches the web and only lists links it found." (value `web`, the default).
  - "AI only": hint "The AI answers from its own knowledge. Nothing is searched, and links are not checked." (value `llm`).
- **Form:** the background, target, format, preferences and the search mode.
- **Starters:** example fills, which fill the fields only.
- **Result:** the list of resources, the path summary, the next steps and the refine controls.
- **History panel:** the last 10 runs in this browser, which can be reopened or cleared.

## Access

- The server action `resourceSuggestAction` checks identity with `validateIdentity()` before any model call. The learning layout also checks identity for the section.
- Nothing from a run is saved on the server. Runs and progress (saved, done) are kept in the browser's history only.
- Web mode sends search queries to a shared search service (see `architecture.md`).

## Exits and outcomes

- "Suggest Resources" (AI only) or "Search & Suggest" (web) creates a list. The list appears under the form.
- Refine buttons run the suggestor again with one more constraint. Each run is added to History.
- "Save" and "Mark done" on a resource change that resource's state and the run's history entry.
- "Clear" (history) removes the browser's history. It does not remove anything on the server, because nothing is kept there.
- Opening a history entry fills the form and shows its result again.

## Open questions

- The exact text of the refine controls' hints and the history panel's labels was read only in part.
- The search service's settings were not read here.
- The web search's query privacy is in question: see `requirements.md`, RESOURCES-Q-01.

## Index

- [architecture.md](architecture.md): the parts, the server action, the two modes and the history.
- [flow.md](flow.md): the form, the two modes, the result, the refine controls and the history, with their on-screen text.
- [design.md](design.md): layout, patterns, and interaction rules.
- [data.md](data.md): the run record, the history and the result fields.
- [requirements.md](requirements.md): the requirements and their status.

Related apps: [Topic of the Day](../topic-of-the-day/README.md), [How to Be 1%](../how-to-be-1-percent/README.md), [Maps & Skills](../maps-and-skills/README.md), [Key Points](../key-points/README.md).

Shared architecture: [../../../webui/architecture.md](../../../webui/architecture.md).

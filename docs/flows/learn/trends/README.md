# Trends & Latest News

Trends & Latest News ("Trends") lets the learner type a topic, pick a time window, and get a short AI-written brief of recent news on it, with a link to every story behind the brief.

## Summary

- The learner types a **Topic** (2 to 200 characters), picks a **Time window** (Past day, Past week, Past month, Past year), and may turn **Latest news only** on or off.
- The server searches news through a SearXNG search server (an open-source metasearch service, reached over HTTP), then asks the signed-in user's AI model to summarise the headlines.
- The result is a **Summary** written only from the headlines and snippets, and a **Latest stories** list. Each story shows its title (a link that opens in a new tab), its host, its date, its snippet, and a **Why it matters** line when the model picked it.
- Nothing is saved to the user's account. Recent searches and the last form are kept in the browser (see [data.md](data.md)).

## Where it is reached

- Navigation: the Learn category, listed as **Trends** in [docs/APP_CATALOGUE.md](../../../APP_CATALOGUE.md) under "Learn (15)".
- URL: `/learn/trends` (the page file is `webui/src/app/(authenticated)/learn/trends/page.tsx`; the route group `(authenticated)` is not part of the URL).
- Redirects from old addresses: none found in the code read for this page. Open question: the navigation registry (`webui/src/features/navigation/lib/app-categories.ts`) has old-address redirects for other Learn tools; Trends was not checked against every entry.

## Sub-apps, tabs, and modes

- None. Trends has one page and no tabs.

## Access

- The Learn layout (`webui/src/app/(authenticated)/learn/layout.tsx`) calls `validateIdentity` before any Learn page renders.
- The search action (`trendsAction` in `webui/src/features/learning/trends/actions.ts`) calls `validateIdentity` again on the server, so a request without a signed-in user is refused.
- The AI summary uses the signed-in user's own AI settings (`getLlmForCurrentUser`, light tier).

## Exits and outcomes

- **Open a story:** opens the news site in a new tab (`target="_blank"`, `rel="noopener noreferrer"`).
- **Copy, Download, Regenerate:** the shared result actions (see [flow.md](flow.md)).
- **Search a wider window:** a button appears when fewer than 3 stories are found.
- **Clear history:** clears the saved list of past searches in the browser.

## Open questions

- The layout at phone widths and the keyboard behaviour were read from the source only; they were not run in a browser.
- The SearXNG server address has a local default in code. The environment variable name is `SEARXNG_API_URL`; its value is not recorded here.
- The shared **Copy**, **Download**, and **Regenerate** buttons are written in `webui/src/features/learning/explainer/components/ResultActions.tsx`, which is shared by several tools. Their labels are quoted from that file in [flow.md](flow.md).

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the request path.
- [flow.md](flow.md): the single page, its states, and its actions.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): the browser-stored records and the news and summary shapes.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.
- Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).
- Related: the [Study Plan](../study-plan/README.md) app, for turning a topic into a roadmap.

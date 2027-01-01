# Web Search: architecture

## Parts

- **Page route** `webui/src/app/(authenticated)/general/web-search/page.tsx`: a server-rendered page. It sets the browser title "Web Search" and renders the tool. It has no data to load.
- **WebSearchPage** `webui/src/features/utilities/web-search/components/WebSearchPage.tsx` (client component): the header, the sticky form card, the result list, skeletons, the empty, no-results and failure states, and the "Copy links" and "Load more results" actions.
- **SearchForm** `.../components/SearchForm.tsx` (client): the query field (with voice input), the engine, result count and search button, and the collapsible **Advanced filters** panel.
- **SearchResultCard** `.../components/SearchResultCard.tsx` (client): one result, with the host, the title link, the snippet, the full address and a copy button.
- **useWebSearch** `.../hooks/useWebSearch.ts` (client hook): keeps the results across pages, removes repeated URLs, and keeps the request behind the results on screen for retry and paging.
- **searchWebAction** `.../actions/search.ts` (Server Action, `"use server"`): checks the request, picks the provider, and returns a success or failure value.
- **Providers**:
  - `.../lib/duckduckgo.ts`: reads the DuckDuckGo HTML pages (two endpoints, with a fallback) and turns them into results. It skips sponsored links and detects a bot-check page.
  - `.../lib/searxng.ts`: calls a self-hosted SearXNG server's JSON search API.
- **Shared helpers**:
  - `.../types/index.ts`: the Zod schemas for the form, the request, the result and the response, and the option lists (regions, time ranges, safe search, engines).
  - `.../lib/safe-url.ts`: accepts only `http:` and `https:` addresses with no user name or password.
  - `.../lib/to-markdown.ts`: builds the numbered Markdown list for copying.
  - `.../lib/search-error.ts`: the `SearchError` class, whose message is safe to show a person.
- **useToolRequest** `webui/src/features/learning/explainer/hooks/useToolRequest.ts`: the shared hook that tracks the pending, error and success state of a request.

## Server and browser split

- **Browser:** the form, the filters, the result list, the copy buttons and the paging. The browser never calls DuckDuckGo or SearXNG. All outside calls happen inside the Server Action.
- **Server:** the Server Action validates the input with Zod, calls the chosen provider, checks the response shape with Zod again, and returns a value. Errors come back as `{ ok: false, error }`, because production builds hide the message of a thrown error.
- **Why it matters:** the search text leaves the app from the server, so the browser does not send requests to the engines. The server address of SearXNG comes from an environment variable on the server, not from the browser.

## Request path

```
Search button → WebSearchPage (react-hook-form, SearchFormSchema checks the query)
  → useWebSearch.submit → useToolRequest → searchWebAction (server)
  → SearchRequestSchema.safeParse
  → PROVIDERS[engine]:
       duckduckgo → html.duckduckgo.com (fallback lite.duckduckgo.com) → parse HTML → results
       searxng    → SEARXNG_API_URL/search?format=json → check shape → results
  → WebSearchResponseSchema.parse
  → { ok: true, data } → hook appends results (page 1 replaces, later pages add new URLs)
  → result cards, with Copy links and Load more results
```

"Load more" sends the same request with `page + 1`, the `nextStart` offset and, for DuckDuckGo, the `vqd` session token from the last response.

## Connections to other apps

- None of its data goes to another app. The Web Search result links are not saved into Notes, Tasks or any other store.
- It uses the shared request hook `useToolRequest`, which the Diagram app also uses. Unlike the Diagram app, this app does not use `usePersistedForm`, so its form is not saved as a draft.
- The app's Markdown copy output is a plain text list. It does not feed the Notes app or the Markdown Viewer.

## AI and external calls

- **No AI model is called.** The app does not call `getLlmForCurrentUser`, and there is no summary.
- **External calls:**
  - DuckDuckGo: the search text and the chosen options (region, time range, safe search, result count, page offset and session token) are sent to `html.duckduckgo.com` and, if needed, `lite.duckduckgo.com`. The request has a 15-second timeout.
  - SearXNG: the same options are sent to the SearXNG server named by `SEARXNG_API_URL`, with a 20-second timeout. If the variable is not set, the code uses a localhost address.
- **What comes back:** titles, addresses and snippets. Addresses are filtered by `safe-url.ts`. Result icons are a neutral icon, not a favicon, so the browser does not contact icon services for each host.
- **On failure** the person sees a plain message, for example the DuckDuckGo-blocked text or "The search could not be completed. Try again." The results already on screen stay.
- The search text can be personal information if it holds a name or a private topic, and it is sent to an outside service. eu-compliance-review applies.

# Web Search: flow

## Steps

1. **Open the page** at `/general/web-search` (from the General hub, or a redirect from `/tools/web-search` or `/utilities/web-search`).
   - Shows the empty state with three example searches.
2. **Type a query** in the field labelled **Search query** (placeholder **Search the web…**). Optional: use voice input, which is the shared `VoiceInput` control.
   - Branch: an empty query shows **Enter what you want to search for** below the field, and the search does not run.
   - Branch: a query over 300 characters shows **Maximum 300 characters**.
3. **Choose the options** (optional):
   - The engine (**DuckDuckGo** or **SearXNG (self-hosted)**).
   - The number of results (**5 results**, **10 results** or **20 results**). The default is 10.
   - Under **Advanced filters**: Region, Time range, Safe search.
4. **Press Search** (the button shows **Searching…** while the search runs).
   - The page shows the loading state: a line **Searching DuckDuckGo for “<query>”…** (or the SearXNG name) with four grey placeholder cards.
   - On a phone the page scrolls to the results.
5. **Read the results.** A count line appears, for example **3 results for “<query>” via DuckDuckGo**, with **· filtered** added when an advanced filter is not at its default.
   - Branch: no results gives the **No results found** card.
   - Branch: a failure gives the red alert, with **Try again**. Results already on screen are kept.
6. **Take an action:**
   - Open a result title (a new tab).
   - **Copy links** for the whole list, or the copy button on one result.
   - **Load more results** to fetch the next page (same search, same filters). It appears only when the engine reports more pages.
7. **Start another search:** change the query and press **Search**. The previous results are cleared when the new search starts.

## Page: Web Search

### Identity

- Route: `/general/web-search`.
- Source: `webui/src/app/(authenticated)/general/web-search/page.tsx` (server component, renders a client component).
- Route group: `(authenticated)`. The real URL is `/general/web-search` (the group name does not appear in the URL).
- Component: `webui/src/features/utilities/web-search/components/WebSearchPage.tsx` (client).

### Purpose

Find real web pages for a query, and show them as plain links with no AI summary.

### Layout regions

1. Header: the page title and a one-line description.
2. Form card (sticky from the small-desktop width up): query field, engine, result count, Search button, and the Advanced filters panel below.
3. Privacy line under the form.
4. Result area: the result list, or one of the states (loading, empty, no results, failure).
5. Footer actions in the result area: **Load more results**, or the failure alert.

### On-screen text

Header and form (source `WebSearchPage.tsx`, `SearchForm.tsx`):

- Title: **Web Search**.
- Description: **Get direct links to real pages, to check a fact or find a source. No AI summary in between.**
- Field: aria-label **Search query**; placeholder **Search the web…**.
- Engine select: aria-label **Search engine**. Options: **DuckDuckGo**, **SearXNG (self-hosted)**.
- Result count select: aria-label **Number of results**. Options: **5 results**, **10 results**, **20 results**.
- Button: **Search**, or **Searching…** while running.
- Collapsible trigger: **Advanced filters**, with a badge **active** when a filter is not at its default.
- Filter labels: **Region**, **Time range**, **Safe search**.
- Filter options from `webui/src/features/utilities/web-search/types/index.ts`:
  - Region: **No region (global)**, **United States (English)**, **United Kingdom (English)**, **Canada (English)**, **Australia (English)**, **India (English)**, **Germany (German)**, **France (French)**, **Spain (Spanish)**, **Italy (Italian)**, **Brazil (Portuguese)**, **Japan (Japanese)**, **South Korea (Korean)**.
  - Time range: **Any time**, **Past day**, **Past week**, **Past month**, **Past year**.
  - Safe search: **Off**, **Moderate**, **Strict**.
- Filter note: **Filters apply to the whole search, including pages loaded with “Load more”.**
- Privacy line: **Your search text is sent to DuckDuckGo to get results.** With SearXNG selected the first words become **Your search text is sent to your SearXNG server to get results.** Followed by **This tool does not keep a history of your searches.**

Empty state (`WebSearchPage.tsx`, `EmptyState`):

- Heading **Find the source yourself**.
- Text **Type what you are looking for, or try one of these:**.
- Example buttons: **next.js 16 caching**, **how to brew cold brew**, **EU AI Act timeline**.

Loading state (`ResultSkeletons`):

- Line **Searching <engine> for “<query>”…**, or **Searching the web…** before a query is known.

Result area (`WebSearchPage.tsx`):

- Count line: **<n> result** or **<n> results** for “<query>” via <engine>, with **· filtered** when filters are set.
- Copy button: **Copy links**.
- Section label (screen readers): **Search results**.
- Footer while loading more: **Loading more results…**.
- Button: **Load more results**.

No results (`NoResults`):

- Heading **No results found**.
- Text **Try different words, or widen the region and time filters.**

Failure (`SearchFailed`):

- Message is the error text, followed on results pages by **The results above are kept.**
- Button: **Try again**.

Result card (`SearchResultCard.tsx`):

- Host name on the first line. Link text is the title. Suffix for screen readers **(opens in a new tab)**.
- Copy button aria-label **Copy link to <title>**, visible text **Copy link**.

Toasts (`WebSearchPage.tsx` and `SearchResultCard.tsx`):

- **Links copied.** / **Could not copy. Select the links and copy them by hand.**
- **Link copied.** / **Could not copy. Select the link and copy it by hand.**

Validation and error text:

- **Enter what you want to search for** (empty query). **Maximum 300 characters** (too long).
- **The search could not be completed. Try again.** (unexpected failure, from `actions/search.ts`).
- **Could not reach the app server. Check your connection and try again.** (from `hooks/useWebSearch.ts`).
- DuckDuckGo blocked: **DuckDuckGo is asking this server to prove it is not a bot, so it returned no results. Wait a few minutes, or switch the engine to SearXNG.** (from `lib/duckduckgo.ts`).
- DuckDuckGo unreadable page: **DuckDuckGo sent a page we could not read. Try again, or switch the engine to SearXNG.**
- SearXNG unreachable: **Unable to reach the SearXNG search server (<reason>). Check that it is running.**

### States

- **Empty:** the three example searches. Nothing is sent until a person presses one. Pressing one fills the field and searches.
- **Loading:** the step line names the engine and the query. The input stays visible and is disabled while the search runs.
- **Error:** a red alert with the message. The query stays in the field. **Try again** repeats the last request. On a later page, the results already shown are kept.
- **Success:** the count line and cards, with **Copy links** and (if the engine has more) **Load more results**.

### Actions

- **Search:** validates the form, clears old results, starts a page-1 search. No confirm (nothing is deleted).
- **Example buttons:** fill the query and search.
- **Advanced filters:** shows or hides the three filter selects. Changing a filter does not re-run the search; the next search uses it.
- **Open a result:** opens the address in a new tab.
- **Copy links / Copy link:** copies to the clipboard. No confirm needed.
- **Load more results:** requests the next page, with the same engine and filters. It appends new addresses only (repeats are removed).
- **Try again:** repeats the last request.

### Data on this page

Nothing is saved. The form values and results live only in the browser tab. See `data.md`.

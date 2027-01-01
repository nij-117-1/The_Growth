# Web Search: requirements

Status key: Built (code does it and the check was read), Partial, Not built, Unknown.

## Functional

- **WEB-SEARCH-FR-01** Built. A person can type a query and get a list of result links.
  - Acceptance: entering a query and pressing **Search** shows a count line and result cards, each with a title link and an address.
  - Source: `webui/src/features/utilities/web-search/components/WebSearchPage.tsx`; `actions/search.ts`.
- **WEB-SEARCH-FR-02** Built. An empty query is refused with a message, and no search runs.
  - Acceptance: pressing **Search** with an empty field shows **Enter what you want to search for**; no request is sent.
  - Source: `types/index.ts` (`SearchFormSchema`, `query`).
- **WEB-SEARCH-FR-03** Built. A query over 300 characters is refused.
  - Acceptance: 301 characters shows **Maximum 300 characters**.
  - Source: `types/index.ts`.
- **WEB-SEARCH-FR-04** Built. The person chooses the engine: DuckDuckGo (default) or SearXNG.
  - Acceptance: the **Search engine** select lists **DuckDuckGo** and **SearXNG (self-hosted)**; the count line names the chosen engine.
  - Source: `types/index.ts` (`ENGINE_OPTIONS`); `WebSearchPage.tsx`.
- **WEB-SEARCH-FR-05** Built. The person chooses 5, 10 or 20 results per page.
  - Acceptance: the **Number of results** select lists **5 results**, **10 results**, **20 results**; the first page has at most that many results.
  - Source: `components/SearchForm.tsx`; `actions/search.ts` (`Number(request.result_count)`).
- **WEB-SEARCH-FR-06** Built. Advanced filters for region, time range and safe search apply to the whole search, including later pages.
  - Acceptance: with **Past week** chosen, the count line shows **· filtered**, and **Load more results** keeps the same filter.
  - Source: `components/SearchForm.tsx`; `hooks/useWebSearch.ts` (`meta.input` reused); `lib/duckduckgo.ts`.
- **WEB-SEARCH-FR-07** Built. **Load more results** appends the next page and does not repeat an address.
  - Acceptance: after loading more, no two cards share an address.
  - Source: `hooks/useWebSearch.ts` (`onSuccess` filters by `url`).
- **WEB-SEARCH-FR-08** Built. Only `http` and `https` addresses are shown as links, and addresses with a user name or password are dropped.
  - Acceptance: a result with a `javascript:` address is not shown.
  - Source: `lib/safe-url.ts`.
- **WEB-SEARCH-FR-09** Built. Each result opens in a new tab, and can be copied by itself.
  - Acceptance: the title link has `target="_blank"` and `rel="noopener noreferrer"`; **Copy link** puts the address on the clipboard and shows **Link copied.**.
  - Source: `components/SearchResultCard.tsx`.
- **WEB-SEARCH-FR-10** Built. **Copy links** copies the whole list as a numbered Markdown list.
  - Acceptance: the clipboard text starts with `Search: <query>` and has one numbered line per result.
  - Source: `lib/to-markdown.ts`; `WebSearchPage.tsx`.
- **WEB-SEARCH-FR-11** Built. A failed search shows the reason in a red alert, keeps earlier results, and offers **Try again**.
  - Acceptance: with the engine unreachable, the alert shows the reason and **Try again** repeats the last request.
  - Source: `WebSearchPage.tsx` (`SearchFailed`); `hooks/useWebSearch.ts`.
- **WEB-SEARCH-FR-12** Built. A search that finds nothing shows **No results found**.
  - Acceptance: a query with no results shows that card.
  - Source: `WebSearchPage.tsx` (`NoResults`).
- **WEB-SEARCH-FR-13** Built. The app does not keep a search history and does not call an AI model.
  - Acceptance: no write to `DATA_DIR`, no session save, and no model call appears in the app's files.
  - Source: `actions/search.ts` (no storage call); `WebSearchPage.tsx` (privacy line **This tool does not keep a history of your searches.**).
- **WEB-SEARCH-FR-14** Partial. The app is reachable only when signed in.
  - Acceptance: a signed-out visit to `/general/web-search` is sent away by the `(authenticated)` layout.
  - Source: `webui/src/app/(authenticated)/layout.tsx` (`validateIdentity`, `requireAccountReady`).
  - Why Partial: the search Server Action does not check identity in its own body; a direct call was not tested. See README open questions.
- **WEB-SEARCH-FR-15** Built. The first page of a new search clears the results of the last one.
  - Acceptance: pressing **Search** with a new query removes the previous cards before the new ones appear.
  - Source: `hooks/useWebSearch.ts` (`submit` sets results to empty).

## Non-functional

- **WEB-SEARCH-NFR-01** Built. Touch targets are 44px on phones and the text is at least 16px in fields inside the General layout, so iOS does not zoom on focus.
  - Acceptance: controls measure `h-11` on phones; `General` layout applies `text-base` to inputs between `md` and `lg`.
  - Source: `webui/src/app/(authenticated)/general/layout.tsx`; `components/SearchForm.tsx`.
- **WEB-SEARCH-NFR-02** Built. Language: the interface text is English.
  - Acceptance: all visible strings in `WebSearchPage.tsx` and `SearchForm.tsx` are English.
  - Source: the component files.
- **WEB-SEARCH-NFR-03** Built. Timeouts: DuckDuckGo requests stop after 15 seconds; SearXNG requests stop after 20 seconds.
  - Acceptance: the fetch call has `AbortSignal.timeout` with those values.
  - Source: `lib/duckduckgo.ts` (`REQUEST_TIMEOUT_MS`); `lib/searxng.ts` (`REQUEST_TIMEOUT_MS`).
- **WEB-SEARCH-NFR-04** Built. Privacy: result icons are a neutral icon, so the browser does not request icons from a third-party service for each host.
  - Acceptance: no favicon URL is built in `SearchResultCard.tsx`.
  - Source: `components/SearchResultCard.tsx` (file header comment).
- **WEB-SEARCH-NFR-05** Unknown. Retention of the outside engine's logs is not in this app's control. No retention period is stated in the code.
  - Acceptance: a written statement from the chosen engine or the SearXNG host operator. Not checked here.
  - Source: none in the repository.

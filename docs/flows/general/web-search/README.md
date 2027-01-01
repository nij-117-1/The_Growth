# Web Search

## Summary

Web Search gets direct links to real web pages, so a person can check a fact or find a source. It shows the page title, the host, a short snippet and the full address for each result. It does not write an AI summary. The search goes to a search engine (DuckDuckGo by default, or a self-hosted SearXNG server), and the results come back as plain links.

The app keeps no history of searches and stores nothing on the server.

## Where it is reached

- Navigation board: the General category, section **Start here**, as **Web Search** (`/general/web-search`). Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Every URL:
  - `/general/web-search` (the only page of this app).
- Redirects from old addresses (from `MOVED_ADDRESSES` in `webui/src/features/navigation/lib/app-categories.ts`):
  - `/tools/web-search` goes to `/general/web-search`.
  - `/utilities/web-search` goes to `/general/web-search`.
- Dashboard: the General category hub page (`/general`) lists it through the catalogue.

## Sub-apps, tabs, and modes

None. The app is one page with one form and one result list. The only expandable part is the **Advanced filters** panel inside the form, which holds three filters (Region, Time range and Safe search). It is not a separate app and has no separate address.

## Access

- The page sits in the `(authenticated)` route group. Its layout calls `requireAccountReady` and `validateIdentity` from `webui/src/features/identity/lib/auth-guard.ts` before the page renders. A person who is not signed in is sent away by that layout.
- The search Server Action (`searchWebAction`) does not call `validateIdentity` itself. See Open questions.

## Exits and outcomes

- **Open a result:** the page title is an external link. It opens in a new tab (`target="_blank"`, `rel="noopener noreferrer"`).
- **Copy links:** copies all loaded results as a numbered Markdown list to the clipboard. The search text is included at the top (`Search: <query>`).
- **Copy one link:** each result has its own copy button, labelled `Copy link to <title>`.
- **Leave the page:** nothing is saved. Coming back starts with an empty form.
- **Outcomes:**
  - Results found: a numbered list of result cards, with a count line.
  - No results: the card **No results found**.
  - Failure: a red alert with the message. Any results already on screen are kept.

## Index

- `architecture.md`: the parts, the server and browser split, and the request path to the search engine.
- `flow.md`: the steps a person takes, and the page specification for `/general/web-search`.
- `design.md`: layout on desktop and on a phone, patterns, colour roles, and interaction rules.
- `data.md`: what is stored (nothing), and what is sent to the search engine.
- `requirements.md`: numbered requirements with status, acceptance check and source.
- Architecture of the whole webui: `../../../webui/architecture.md`.

## Open questions

- The search Server Action has no identity check in its own body. Whether a direct call to the action without a signed-in session is refused was not checked. This review read the code only; it did not run a request.
- The page title metadata reads **Web Search | Tools**, while the app is in the General category. This is a label left from the old Tools name. Not changed here.
- Result layout at phone widths and the sticky search bar on a phone were not run in a browser. Checked by reading the classes only.
- The DuckDuckGo blocked message and the SearXNG setup were read from code. Whether the live engines answer was not tested.

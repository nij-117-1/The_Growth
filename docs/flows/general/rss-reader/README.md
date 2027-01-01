# RSS Reader

## Summary

The RSS Reader brings articles from the feeds a person follows (RSS 2.0 or Atom) into one list. The person can search, filter by feed, category and time range, open an article in a reader pane, and track which articles have been read. A second tab, the Manager, adds, edits, tests, enables, refreshes and deletes the feeds.

The server fetches each feed. The browser never requests a feed address directly. Feed addresses that point at local or private networks are refused.

Feed lists and read marks are saved per signed-in person, in that person's data folder on the server.

## Where it is reached

- Navigation board: the General category, as **RSS Reader** (`/general/rss/viewer`). Source: `webui/src/features/navigation/lib/app-categories.ts` (line 163).
- Every URL in this app:
  - `/general/rss` redirects to `/general/rss/viewer` (`webui/src/app/(authenticated)/general/rss/page.tsx`).
  - `/general/rss/viewer`: the reader (main page).
  - `/general/rss/manager`: the feed manager (a real page, see Open questions).
  - `/general/rss/read`: a route handler (POST only) that saves read marks. It is not a page a person visits. See `architecture.md`.
- Redirects from old addresses (`webui/next.config.ts`):
  - `/tools/rss/*` goes to `/general/rss/*`.
  - `/utilities/rss/*` goes to `/general/rss/*`.
- Page title metadata: **RSS Viewer | Tools** (viewer) and **RSS Feed Manager | Tools** (manager). The on-page titles are **RSS Viewer** and **RSS Manager**.
- The General category hub (`/general`) lists it.

## Sub-apps, tabs, and modes

- **Viewer** tab (`/general/rss/viewer`): the article list, the filters, the reader pane, the unread count, the refresh control.
- **Manager** tab (`/general/rss/manager`): the feed cards, **Add feed**, and the feed form (**Add feed** or **Edit feed**, with **Test feed**).
- The two tabs are switched by a tab bar (`RssTabs.tsx`, labels **Viewer** and **Manager**).

## Access

- Both pages sit in the `(authenticated)` route group. The layout checks sign-in (`validateIdentity`) and account readiness (`requireAccountReady`).
- Every feed and read action calls `validateIdentity()` on the server and uses the returned username for storage. The browser cannot choose whose feeds are read.
- The read-marks route also refuses requests whose `Sec-Fetch-Site` header is cross-site (403).
- Feed addresses must be http or https, must not contain a user name or password, and must not resolve to a private or local network address.

## Exits and outcomes

- **Open original:** opens the article's link in a new tab (marked **(opens in a new tab)** for screen readers in the Manager).
- **Back to articles:** returns from the reader pane to the list.
- **Next unread article:** moves the reader to the next unread article in the filtered list.
- **Open Manager** / **Add your own feed:** go to the Manager tab.
- **Follow** (suggested feeds, when the list is empty): adds Hacker News, BBC World or NASA to the person's feeds in one tap.
- **Outcomes:**
  - A list of article cards with title, source, category, date and an **Unread** label.
  - A status line when some feeds could not load: **Could not load <feed names>. Check the address in the Manager.**
  - Empty states: **No articles yet**, **No articles match**, and **You're all caught up** (when everything shown has been read).
  - Failures: a toast **Fetch failed** in the Manager, and alerts when the feed list cannot load.

## Index

- `architecture.md`: parts, the server and browser split, request paths, the fetch guard, the cache, and the read-marks route.
- `flow.md`: steps and the page specifications (viewer and manager).
- `design.md`: layout, patterns, colour roles, and interaction rules.
- `data.md`: the stored feed list, the read marks, the article fields, and what leaves the server.
- `requirements.md`: numbered requirements with status.
- Architecture of the whole webui: `../../../webui/architecture.md`.

## Open questions

- `webui/src/features/navigation/lib/app-categories.ts` (line 312) maps `/general/rss/manager` to a redirect to the viewer. A `manager/page.tsx` also exists and renders the Manager. `next.config.ts` does not redirect it. The code shows the page; the redirect entry was not checked against a live app. The two need reconciling by the owner.
- `docs/APP_CATALOGUE.md` under **General (9)** lists only `/general/rss/viewer` for this app. The routes `/general/rss/manager` (a page, the Manager tab) and `/general/rss/read` (a POST route, not a page) are not listed there.
- The in-memory feed cache is per server process. After a restart, or with several server processes, each feed is fetched again. This was read from code, not measured.
- The layout at phone widths, the reader pane, and the read-mark behaviour were not run in a browser.
- Dark-mode contrast of the **Unread** label and the status lines was not checked.

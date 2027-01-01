# RSS Reader: architecture

## Parts

- **Route group** `webui/src/app/(authenticated)/general/rss/`:
  - `page.tsx`: redirects `/general/rss` to `/general/rss/viewer`.
  - `viewer/page.tsx`: server component. Sets the title **RSS Viewer** and renders the viewer.
  - `manager/page.tsx`: server component. Sets the title **RSS Manager** and renders the manager.
  - `read/route.ts`: a POST route that saves read marks.
- **RssViewerPage** `webui/src/features/utilities/rss/components/viewer/RssViewerPage.tsx` (client): the header (title, unread count, refresh, tabs), the filter bar, the article list, the reader pane, and the empty and caught-up states.
- **FilterBar** `.../components/viewer/FilterBar.tsx`: the search box, the feed select, the category select, the time range select, and **Unread only**.
- **FeedItemCard** `.../components/viewer/FeedItemCard.tsx`: one article in the list.
- **ArticleReader** `.../components/viewer/ArticleReader.tsx`: the reader pane with **Back to articles**, **Open original** and **Next unread article**.
- **RssManagerPage** `.../components/manager/RssManagerPage.tsx` (client): the feed list, the add control, and the feed dialog.
- **FeedCard** `.../components/manager/FeedCard.tsx`: one feed with its name, category, refresh interval, enable switch, refresh, edit and delete (delete asks for confirmation).
- **FeedFormDialog** `.../components/manager/FeedFormDialog.tsx`: the add and edit form, with **Test feed**.
- **RssTabs** `.../components/RssTabs.tsx`: the Viewer and Manager tab bar.
- **useFeedViewer** `.../hooks/useFeedViewer.ts`: the filters, the loaded items, the errors, the refresh state, and the filtering.
- **useRssFeeds** `.../hooks/useRssFeeds.ts`: the feed list, used by the manager and the viewer's feed filter.
- **useReadState** `.../hooks/useReadState.ts`: loads the read list once, keeps a set of read keys in the page, and saves new read keys in batches of up to 500.
- **Feed actions** `.../actions/feeds.ts` (Server Actions): list, create, update and delete a feed. Each checks identity, validates input with Zod, and writes under a lock.
- **Fetch actions** `.../actions/fetch.ts` (Server Actions): fetch one feed, refresh one feed, fetch all enabled feeds, refresh all, and preview a raw address. The merged list is capped at 500 items.
- **Read actions** `.../actions/read.ts` (Server Action): returns the person's read keys.
- **Fetch guard** `.../lib/safe-get.ts` (server-only): downloads a feed with safety limits (details below).
- **Feed loader** `.../lib/fetch-feed.ts` (server-only): checks the cache, downloads and parses on a miss, and stamps the current feed id and name on each item.
- **Cache** `.../lib/cache.ts`: an in-memory map keyed by feed address, with a time-to-live per feed (the feed's refresh interval).
- **Parser** `.../lib/rss-parser.ts`: reads RSS 2.0 and Atom XML into normalized items. Keeps only http and https links.
- **Read state** `.../lib/read-state.ts`: the stable key for an article, the key limits, and the list rules (newest marks kept, up to 2,000).
- **Stores** `.../lib/store.ts` (feed list) and `.../lib/read-store.ts` (read marks): read and write per person, through the shared user-data store.
- **Suggested feeds** `.../lib/suggested-feeds.ts`: the three one-tap feeds.
- **Catalogue** `.../lib/catalog.ts`: the tool's registry entry.
- **Types** `.../types/index.ts`: feed config schema, input and patch schemas, item schema, the filter state and the time ranges.

## Server and browser split

- **Browser:** the list, the filters, the reader, the read marks on screen, and the manager forms. It sends a feed id (not an address) to the server for fetch and edit actions.
- **Server:** everything that touches a feed address or a person's data. The server reads the feed list, downloads each feed, parses it, caches it, merges the items, and returns them. The server also decides whose list to use from the signed-in identity.
- **Why it matters:** the feed is fetched from the server, so the browser does not reach the feed host, and the person's identity is never taken from the request body.

## Fetch guard (server-only, `safe-get.ts`)

- Only http and https addresses are allowed. User names and passwords in the address are refused.
- Each address is resolved and checked. Loopback, private, link-local, carrier-grade NAT, multicast and other special ranges are refused. The check is applied again for each redirect.
- Up to 4 redirects are followed. More than that shows **The feed redirected too many times.**
- Maximum download: 4 MB. Larger shows **The feed is larger than 4 MB.**
- Timeout: 15 seconds for the whole request.
- Compressed responses (gzip, deflate, brotli) are decoded.

## Cache

- Key: the feed address. Time-to-live: the feed's refresh interval (15 minutes to 24 hours; 60 minutes by default).
- Served from cache unless the person presses refresh. **Refresh all** (and single refresh) bypass the cache.
- The cache is held in memory on the server process. It is not saved to disk.
- Editing a feed's address, or deleting a feed, removes its old cache entry.

## Request paths

Viewer load:

```
Viewer opens → RssViewerPage
  → useFeedViewer → fetchAllFeedsAction (server)
      → validateIdentity → readFeeds(username) → enabled feeds only
      → for each feed, in parallel: fetchFeed(feed)
          → cache hit? use it; otherwise loadFeed → safeGet (guard) → parseFeedXml → cache set
      → merge items, sort by publish date (newest first), keep 500
      → { items, fetchedAt, fromCache, failed }
  → useReadState → listReadKeysAction (server) → read marks set in the page
```

Manual refresh:

```
Refresh → refreshAllFeedsAction (server) → fetchMerged(bypassCache = true)
```

Marking read:

```
Article opened (or Mark all read) → markRead(keys) → set updated on screen at once
  → saveReadKeys (batches of up to 500) → POST /general/rss/read (keepalive)
      → same-origin check → validateIdentity → Zod (keys: 1 to 500, each up to 1,000 characters)
      → recordReadKeys(username) → read-modify-write under the file lock → 204
```

Manager:

```
Add / edit / delete / enable → createFeedAction / updateFeedAction / deleteFeedAction
  → validateIdentity → Zod (RssFeedInputSchema, with http or https only)
  → updateFeeds(username) under the lock (duplicate address refused: "You already follow this feed.")
  → revalidatePath("/general/rss")
Test feed → fetchFeedUrlAction (preview; nothing saved, nothing cached)
Fetch / refresh one → fetchFeedAction / refreshFeedAction (by feed id, checked against the person's list)
```

## Connections to other apps

- None. The feed list and read marks are private to this app. The feeds the app reads are public web addresses the person chose.

## External calls

- **Feed hosts (server fetch):** each enabled feed's address is requested from the server when the viewer loads (or the cache is stale), and when the person refreshes or tests a feed. The request carries no personal data from the app; it is a plain web request from the server.
- **Suggested feeds:** Hacker News (`hnrss.org`), BBC World (`feeds.bbci.co.uk`) and NASA (`nasa.gov`) are reached only when the person chooses them, or has them in the list.
- **No AI model** is used by this app.

## On-failure behaviour

- A single feed that fails is skipped and its name is listed in **Could not load <names>**. Other feeds still show.
- If every enabled feed fails: **None of your feeds could be loaded. Check your connection, then Refresh.**
- A refresh that fails keeps the cached copy of that feed.
- A feed whose address has changed and is no longer valid is refused when saved (validation messages are shown in the form).

## Open questions

- The cache is in memory. Its behaviour with several server processes was not tested.
- The server logs the name and error of a skipped feed (`console.error`). What the logs keep, and for how long, is set by the host.

# RSS Reader: flow

## Steps

1. **Open the reader** at `/general/rss/viewer` (or `/general/rss`, which redirects here).
   - The list loads the articles from all enabled feeds, newest first. While it loads, skeleton rows show.
   - Read marks load from the account and are applied to the list.
   - Branch: no feeds yet: the empty state **No articles yet** with the suggested feeds (**Follow Hacker News**, **Follow BBC World**, **Follow NASA**) and **Add your own feed**.
   - Branch: feeds exist but all are turned off: **Turn a feed back on in the Manager to see its articles here.**
   - Branch: some feeds fail: the status line **Could not load <names>. Check the address in the Manager.**
   - Branch: every feed fails: the alert **None of your feeds could be loaded. Check your connection, then Refresh.**
2. **Filter the list** (optional): type in **Search articles…**; choose **All feeds** (or one feed); **All categories** (or one category); **All time**, **Last 24 hours**, **Last 7 days**, or **Last 30 days**; turn on **Unread only**.
   - Branch: nothing matches: **No articles match**, with **Try a different search term or widen the time range.** (or **No posts fit the selected category or time range.**).
3. **Read an article:** tap or press an article card. The reader pane opens with the title, source, date and summary or full text.
   - The article is marked read when it is opened. The **Unread** label goes, and the unread count in the header goes down.
   - **Open original** opens the article's own page in a new tab.
   - **Back to articles** returns to the list.
   - **Next unread article** moves to the next unread article in the filtered list.
4. **Mark all read:** **Mark all read** marks every article in the current filtered list as read. It does not ask first.
   - Branch: everything shown is read: **You're all caught up** with the note for the filter.
5. **Refresh:** **Refresh** fetches every enabled feed again, bypassing the saved copies. It shows a spinner while it runs.
   - Branch: a refresh fails for one feed: the cached copy is kept and the feed is listed under **Could not load**.
6. **Go to the Manager:** the **Manager** tab (or **Open Manager**) opens `/general/rss/manager`.
7. **Add a feed** (Manager): press **Add feed**. Enter **Feed URL** (placeholder `https://news.ycombinator.com/rss`), **Name** (placeholder **e.g. Hacker News**), **Category** (placeholder **e.g. Tech**), **Refresh interval** (from **15 minutes** to **24 hours**; default 60), and **Enabled**. Press **Test feed** to preview the address first, or **Add feed** to save.
   - Branch: the address is not http or https, or has a user name or password: the form shows the message.
   - Branch: the feed is already followed: **You already follow this feed.**
8. **Edit, refresh, switch on or off, or delete a feed** (Manager):
   - **Edit** (the edit button labelled **Edit <name>**) opens the same form, titled **Edit feed**, with **Save changes**.
   - **Refresh** on one feed fetches it again.
   - The **Enabled** switch turns the feed on or off. A disabled feed shows the **Disabled** badge and its articles leave the viewer.
   - **Delete** asks for confirmation: **Delete “<name>”?** with the note that the feed's posts leave the viewer. Confirm with **Delete**, or **Cancel**.
9. **Suggested feeds** (Viewer, empty state): press **Follow Hacker News**, **Follow BBC World** or **Follow NASA** to add it in one tap. The button shows a spinner while it runs. A failure shows an alert under the buttons.

## Page: RSS Viewer

### Identity

- Route: `/general/rss/viewer`.
- Source: `webui/src/app/(authenticated)/general/rss/viewer/page.tsx` (server component; renders the client page).
- Route group: `(authenticated)`. The real URL is `/general/rss/viewer`.
- Component: `webui/src/features/utilities/rss/components/viewer/RssViewerPage.tsx` (client).

### Purpose

Read the articles from the feeds a person follows, in one list, with search, filters and read tracking.

### Layout regions

1. Header: the title and the unread count, the **Refresh** control, and the **Viewer** / **Manager** tab bar (`RssTabs`).
2. Filter bar: the search box, **All feeds**, **All categories**, the time range select and **Unread only**.
3. Main area: the list of article cards, or the reader pane when an article is open (the reader replaces the list on phones; the two panes sit side by side on wide screens).
4. Reader pane: **Back to articles**, **Open original**, **Next unread article**, and the article text.

### On-screen text

Tabs: **Viewer**, **Manager**. Tab bar label **RSS feed views**.

Filter bar (`FilterBar.tsx`):

- Search placeholder **Search articles…**.
- Labels **Feed** (select placeholder **All feeds**), **Category** (placeholder **All categories**), **Time range** (placeholder **All time**). Time options: **All time**, **Last 24 hours**, **Last 7 days**, **Last 30 days**.
- Checkbox-style control **Unread only**.

Article card (`FeedItemCard.tsx`): the **Unread** label on unread items; the relative time of the article.

Reader (`ArticleReader.tsx`): **Back to articles**, **Open original**, **Next unread article**.

Header and list:

- Unread count in the header and the **All read · ** prefix when nothing is unread.
- **Mark all read**.
- Status line **Could not load <names>. Check the address in the Manager.** (role status).
- Empty state titles: **No articles yet**, **No articles match**.
- Empty state texts: **Follow a blog or news site, such as Hacker News or BBC World, and read its new posts here.**; **Turn a feed back on in the Manager to see its articles here.**; **The selected feeds returned no posts. Try Refresh later, or check the feed URL in the Manager.**; **Try a different search term or widen the time range.**; **No posts fit the selected category or time range.**
- Caught-up state: **You're all caught up**.
- Suggested-feed buttons: **Follow Hacker News**, **Follow BBC World**, **Follow NASA**. Link **Add your own feed**; **Open Manager**.
- Alerts: the follow error (role alert); the load error.

### States

- **Empty:** no feeds (suggested feeds shown), or feeds with no posts, or all feeds off.
- **Loading:** skeleton rows in the list while the feeds load.
- **Error:** the alert for a total failure; the status line for a partial failure. The cached copies are kept where they exist.
- **Success:** the filtered list, the reader pane when an article is open, and the unread count.
- **Caught up:** **You're all caught up** when no unread articles remain in the filtered list.

### Actions

- **Open an article:** marks it read at once. No confirm.
- **Open original:** opens the article's link in a new tab. No confirm.
- **Next unread article:** opens the next unread article in the filtered list.
- **Mark all read:** marks every article in the filtered list read. No confirm and no undo in the app.
- **Refresh:** fetches every enabled feed again. No confirm.
- **Search and filters:** apply at once.
- **Follow (suggested feed):** adds the feed to the list. No confirm.
- **Back (browser):** closes the reader pane.

## Page: RSS Manager

### Identity

- Route: `/general/rss/manager`.
- Source: `webui/src/app/(authenticated)/general/rss/manager/page.tsx`.
- Component: `webui/src/features/utilities/rss/components/manager/RssManagerPage.tsx` (client).

### Purpose

Keep the list of feeds the person follows: add, edit, test, switch on or off, refresh and delete them.

### Layout regions

1. Header: the title **RSS Manager**, the **Add feed** button, and the tab bar.
2. Feed list: one card per feed (name, address link, category, refresh interval, enabled switch, actions).
3. Feed dialog: **Add feed** or **Edit feed**, with sections for the address and name, and settings.
4. Delete confirmation dialog.

### On-screen text

Header: **RSS Manager**; button **Add feed** (on phones the label is hidden and only the icon shows).

Empty state: **No feeds configured yet**.

Feed card: the name; the badge **Disabled** (when off); the address (opens in a new tab, with the screen-reader text **(opens in a new tab)**); **Refreshes every <interval>**; controls labelled **Refresh <name>**, **Edit <name>** and **Delete <name>**; the enabled switch.

Feed dialog:

- Title **Add feed** or **Edit feed**.
- Field **Feed URL** (placeholder `https://news.ycombinator.com/rss`); **Test feed**.
- Field **Name** (placeholder **e.g. Hacker News**).
- Section **Settings**: field **Category** (placeholder **e.g. Tech**); **Refresh interval** (placeholder **Select an interval**; options from **15 minutes** to **24 hours**); switch **Enabled**, with the note **Disabled feeds are hidden from the viewer.**
- Button **Add feed** (create) or **Save changes** (edit); **Cancel**.

Delete dialog: title **Delete “<name>”?**; text **You will stop following this feed and its posts leave the viewer. To read it again you have to add it again.**; buttons **Cancel**, **Delete**.

Messages: toast **Fetch failed** with the reason (or **Could not fetch the feed.**); **Enter a feed address to test.**; the validation messages (for example **Enter a valid URL**, **Feed URL must start with http:// or https://**, **Name is required**, **Category is required**, **You already follow this feed.**, **This feed no longer exists. Reload the page.**).

### States

- **Empty:** **No feeds configured yet** with the add control.
- **Loading:** the feed list waits for the server.
- **Error:** **Could not load your feeds: <error>. Refresh the page to try again.**
- **Busy:** buttons are disabled while a save, delete or refresh runs; the refresh icon spins.

### Actions

- **Add feed:** opens the dialog. **Add feed** (in the dialog) saves. No confirm.
- **Test feed:** previews the address (nothing saved). No confirm.
- **Edit:** opens the dialog with the current values. **Save changes** saves.
- **Refresh (one feed):** fetches that feed again, bypassing the cache.
- **Enabled switch:** turns the feed on or off at once. No confirm.
- **Delete:** confirm with **Delete** in the dialog. Destructive; the dialog is the confirm. Removes the feed and its cached copy. The person's read marks for its articles are kept in the read list.

## Route: /general/rss/read (not a page)

- A POST route that saves read marks for the signed-in person. It is called by the reader, not visited.
- Request: a list of 1 to 500 article keys, each up to 1,000 characters.
- Response: 204 on success; 400 for a bad body; 403 when the request is from another site; the sign-in check runs first.

## Data on these pages

See `data.md`.

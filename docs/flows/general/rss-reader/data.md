# RSS Reader: data

## Stored records

### 1. Feed list (server, one list per person)

- **Name:** the feed list, namespace `rss-feeds`.
- **Storage:** one JSON file in the app data folder: `<user-data folder>/<username>/rss-feeds.json`. The user-data folder is `USER_DATA_DIR` if set, otherwise `DATA_DIR/user-data`.
- **Owner key:** the signed-in username, from the server's identity check. The browser cannot choose it.
- **Write frequency:** one write per add, edit, enable or disable, or delete. Each write is a locked read-modify-write.
- **Size:** no count limit is set in the code.
- **Corrupt file:** if the saved file is not a list, the app refuses to read or save it, so a later save cannot erase it.

Fields of one feed:

- **id**: text, required. A random unique id made on the server when the feed is added.
- **name**: text, required, 1 to 120 characters, trimmed. Set by the person.
- **url**: text, required, a valid absolute address. Must start with http:// or https:// when saved. Set by the person.
- **category**: text, required, 1 to 80 characters, trimmed. Set by the person.
- **enabled**: yes or no. Default yes. Set by the person.
- **refreshIntervalMinutes**: whole number, 1 to 1,440. The form offers 15, 30, 60, 360, 720 and 1,440 minutes (15 minutes, 30 minutes, 1 hour, 6, 12 and 24 hours). Default 60. Set by the person.
- **createdAt**: text, ISO date and time. Set by the app when the feed is added.
- **updatedAt**: text, ISO date and time. Set by the app on each change.

### 2. Read marks (server, one list per person)

- **Name:** the read list, namespace `rss-read`.
- **Storage:** one JSON file in the app data folder: `<user-data folder>/<username>/rss-read.json`.
- **Owner key:** the signed-in username.
- **Write frequency:** one write per batch of marked articles (opening an article, or **Mark all read**), in batches of up to 500 keys.
- **Size:** at most 2,000 keys. When the list passes 2,000, the oldest marks are dropped.

Each entry is a text key for one article, made from the feed's id, a `|`, and the article's guid, so the same article in two feeds is kept apart. Only the first 800 characters of the guid are used, so a key stays within the 1,000-character limit.

Entries that are not text, are empty, or are longer than 1,000 characters are dropped when the list is read.

### 3. Article cache (server memory, not saved)

- Held in memory on the server process, keyed by feed address.
- Each entry is the parsed list of articles for that feed, with the time it expires (the feed's refresh interval).
- Lost when the server restarts. Not written to any file.

### 4. Browser state (this browser only)

- The viewer keeps its filters (search, feed, category, time range, unread only) in the page. A reload resets them.
- The read set is held in the page and loaded from the server. It is not saved in the browser's storage.
- The search box text, and the reader's open article, are kept in the page only.

### 5. Article fields (from feeds, not stored as a file)

Each article from a feed is normalized to these fields, and is kept in the cache and sent to the page:

- **guid**: text. The feed's id for the article. When the feed gives none, the article's link is used, or else the feed id with the start of the title and description. A repeated guid in one feed keeps only the first article.
- **title**: text. Tags removed.
- **link**: text. Only http and https links are kept; others are blank.
- **description**, **content**: text. Plain text taken from the feed's HTML fields.
- **pubDate**: text, ISO date. Empty when the feed's date cannot be read.
- **author**: text.
- **categories**: a list of text items.
- **media**: an optional image or media link (its address and type), only when the feed gives one.
- **feedId**, **feedName**: the id and name of the feed the article came from (stamped by the app on each read).

## Example records

Feed list (one feed, made-up values):

```
[
  {
    "id": "3f9c2a1e-7b4d-4c8e-9a61-2d5e8f0b1c77",
    "name": "Example News",
    "url": "https://news.example.com/rss",
    "category": "News",
    "enabled": true,
    "refreshIntervalMinutes": 60,
    "createdAt": "2027-01-01T08:00:00.000Z",
    "updatedAt": "2027-01-01T08:00:00.000Z"
  }
]
```

Read marks (made-up values):

```
[
  "3f9c2a1e-7b4d-4c8e-9a61-2d5e8f0b1c77|https://news.example.com/articles/42"
]
```

## What is sent out

- **To the feed hosts:** a plain web request from the server for each enabled feed (and for a feed being tested). It carries no personal data from this app. The feed host sees the server's address, not the person's.
- **To the browser:** the merged article list, the feed list (for the manager), and the read keys, as needed for display.
- **Not sent to any other service.** No AI model is used.

## Data received

- Feed content from the feed hosts: the articles, as the feed gives them. Only http and https links are kept.

## Lifecycle

- **Created:**
  - A feed: when added (from the Manager or a suggested feed).
  - A read mark: when an article is opened or **Mark all read** is used.
  - A cache entry: on the first fetch of a feed after it expires or is not yet loaded.
- **Changed:**
  - A feed: when edited or switched on or off.
  - The read list: when more articles are marked read.
- **Deleted:**
  - A feed: when deleted (after the dialog's **Delete**). Its cache entry is removed. Its read marks stay in the read list.
  - Read marks: dropped by the 2,000-key limit (oldest first). There is no option to clear them in the app.
  - Cache entries: when they expire, or when the feed is deleted, edited, or the server restarts.
- **Exported:** none. No download of feeds or read marks is offered.

## Links to other apps' data

None. The feed list and read marks are used only by this app.

## Open questions

- There is no app control to clear the read list. Whether the owner wants one is not decided in the code.
- The feed list and read list have no retention period in the code beyond the read-mark limit; the person's own delete of a feed is the only removal of a feed.
- The feed hosts see the server's address, and may keep their own logs. What they keep is set by each feed host.

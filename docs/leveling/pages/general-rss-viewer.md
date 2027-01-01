# RSS Reader
Status: stays as is
Address: `/general/rss/viewer`
## Purpose
Follow blogs and news sites and read new posts in one quiet place.
## What is inside
Two views linked by tabs (`RssTabs`).
- Viewer (this page): search and filter articles, read them, "Unread only", "Mark all read", "Next unread article", Refresh.
- Manager (`/general/rss/manager`): add, edit and switch feeds.
- `/general/rss` redirects to the viewer.
- Keeps the feed list and read marks per person.
## Design
Tool page (`../changes/DESIGN.md`). No shared game block. Theme tokens only, so the Quest look reaches it through them.
```
Desktop                       Phone
┌ [Viewer|Manager] Refresh ┐  ┌ tabs, Refresh ┐
│ filters                  │  │ list          │
│ list      │ article      │  │ tap: article  │
└───────────┴──────────────┘  └───────────────┘
```
No single main button; choosing an article is the action.
- Empty: suggested feeds with one-tap "Follow", "Open Manager", "Add your own feed".
- Loading: "Loading articles…".
- Error: "Could not load your feeds" with a refresh hint.
- Done: "All read".
## Flow
Follow a feed, refresh, read, mark read, go to the next unread one.
## Connections
- Comes from: `/general` (the Tools area from S12, `../changes/tools.md`), search and the menu.
- Goes to: `/general/rss/manager` (set-up, no data passed) and the article's own site.
- Reads: the feed list (`rss-feeds.json`), fetched feeds and read marks (`rss-read.json`).
- Writes: read marks, and a followed feed. No activity log key, proof or XP. No time beat.
## Skill and modes
None. Tools are outside the game (K03 in `../MERGE_MAP.md`). No skill is sent to the AI, and there is no Practice/Test.
## Build
No page change. S12 may title `/general` "Tools" and update navigation (`../changes/tools.md`). S13 changes theme tokens only.
## Done when
- A followed feed shows articles, and read marks persist.
- `/general/rss` reaches the viewer.
- No Finish panel, XP, rank, quest or switch appears.
- `/general/*` counts no time (S03).
## Discussion points
- Reading XP: proposal is none, because reading gives no XP. Other option: none was raised.
- Send an article to the Reader (`learn-reader.md`): proposal is not yet (suggested, not decided).
## Decisions

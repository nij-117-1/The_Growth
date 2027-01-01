# Web Search
Status: stays as is
Address: `/general/web-search`
## Purpose
Get direct links to real pages, to check a fact or find a source. No AI summary.
## What is inside
One page, no tabs.
- Search box, engine (DuckDuckGo or a self-hosted SearXNG), number of results (5, 10, 20).
- Filters: region, time range, safe search.
- Result list with "Copy link" per result, "Copy links" for all, and "Load more".
- Keeps nothing. There is no search history.
## Design
Tool page (`../changes/DESIGN.md`). No shared game block. Theme tokens only, so the Quest look reaches it through them.
```
Desktop and phone, one column
┌ Web Search ─────────────────┐
│ [query] [engine] [n] [Search]│
│ filters                      │
├──────────────────────────────┤
│ 1. result          [Copy]    │
│ [ Load more ]                │
└──────────────────────────────┘
```
Main button: Search. Phone keeps the same column with 44px targets.
- Empty: "Find the source yourself" with example queries.
- Loading: names the engine and the query, with skeleton rows.
- Error: the message and "Try again". Results already shown are kept.
- Done: result count, or "No results found".
## Flow
Type a query, search, open or copy a link. No next step is offered.
## Connections
- Comes from: `/general` (the Tools area from S12, `../changes/tools.md`), search and the menu.
- Goes to: outside web pages (result links), and the clipboard (links as Markdown). It passes nothing to another app page. It is not part of Sources (`sources.md`, G23).
- Reads: the search engine's results. The query is sent to DuckDuckGo or your SearXNG server.
- Writes: nothing. No activity log key, proof or XP. No time beat.
## Skill and modes
None. Tools are outside the game (K03 in `../MERGE_MAP.md`). No skill is sent to the AI, and there is no Practice/Test.
## Build
No page change. S12 may title `/general` "Tools" and update navigation (`../changes/tools.md`). S13 changes theme tokens only.
## Done when
- A search returns links and copies them.
- Reloading shows no past searches.
- No Finish panel, XP, rank, quest or switch appears.
- `/general/*` counts no time (S03).
## Discussion points
- A "Next step" link: proposal is none yet (suggested, not decided). Other option: send a result link to the Reader (`learn-reader.md`).
## Decisions

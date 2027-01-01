# A07 Researcher
Status: proposed merge A07 (Good; not approved)
## Purpose
Find and understand sources, with citations.
## Agents inside
- Researcher (`builtin-researcher`): web, news, arXiv and saved feeds, cited with links.
- Reading Companion (`builtin-reading-companion`): answers from the person's PDFs and highlights with page numbers.
- Merged: one Researcher, id `builtin-researcher` (suggested, not decided).
## Tools
All read only, no approval, not logged.
- Researcher: `web_search`, `research_news`, `arxiv_search`, `arxiv_read_paper`, `rss_list_feeds`, `rss_latest_items`.
- Reading Companion: `reading_list_documents`, `reading_search`, `reading_read_pages`, `reading_list_marks`.
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts off for both; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Comes from: the agent list in Chat (`/chat/agents?agent=<id>`) and `/agent-builder/prebuilt`.
- Starter packs: coding (Researcher), knowledge (Reading Companion). No document or topic is passed in the address.
- Links to: source links, `/learn/reader/<id>`.
- Reads: web search service, arXiv, RSS feeds, PDF library. Writes: chats only.
## XP and log
Talking gives no XP. Opening the agent gives no XP. Reading and searching earn nothing. Neither has a judged exercise, including the Companion's chat quiz.
## Skill and subskill
No switch and no Practice/Test: Chat follows the active skill. Chats and memory are kept per skill. No subskill is passed today.
## Design
Same as the Chat page (`../agents-and-chat.md`).
## If the merge is rejected
Both stay as today.
## Build
S12A only if approved. No other step. Sources (`../sources.md`) and Reader (`../learn-reader.md`) are the matching pages.
## Done when
- After a merge: all ten tools work, old chats open, old links reach Researcher.
- Answers still separate source claims from the model's own knowledge.
## Discussion points
- One agent mixes private documents and web search. Proposal: merge, search only on request for document questions. Other option: keep two so document text never goes into a web query.
## Decisions

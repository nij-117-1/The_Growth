# Sources
Status: proposed merge G23
Address: `/learn/resource-suggestor`
## Purpose
Open it to find something to read or take: courses, news or papers.
## What is inside
Tabs in `?tool=`.
- Resources (old `/learn/resource-suggestor`): courses, books and articles, each saved or marked done. Keeps the last 10 runs in this browser.
- Trends (old `/learn/trends`): recent news on a topic with an AI summary and links. Keeps recent results.
- Papers (old `/learn/arxiv`): arXiv search and "Continue reading".
- One paper (`/learn/arxiv/paper/<id>`): abstract, PDF and a chat about it. The address stays.
## Design
Tabs page. One column on phone; the paper page keeps its separate paper and chat views.

```
[Resources | Trends | Papers]
Topic: [______]  [For Python | General]
 result cards with links
 Explain this · Test yourself
```

Shared blocks: Tabs page, Skill switch, Handoff. No Finish panel, as Sources is not treated as a training app (suggested, not decided).
Main button: the search or suggest action.
Empty: example starters; no history yet.
Loading: "Searching", topic kept.
Error: "Try again"; saved history and chats stay.
Done: results with links. Nothing to finish.
## Flow
1. Type a topic or arrive with one.
2. Search and open a link or paper.
3. "Explain this" or "Test yourself".
## Connections
- Comes from: menu, skill boards, handoffs with `?topic=`, `?skill=`, `?sub=`.
- Goes to: outside sites; `/learn/arxiv/paper/<id>`; `/learn/adaptive-tutor?topic=` with the topic or paper title (`learn-a-topic.md`); `/test-yourself/mcq` after a finished resource (`test.md`); "Read later" opens `/learn/reader` (`learn-reader.md`), proposed with the merge.
- Reads: history, paper chats of the active subject, active skill.
- Writes: saved resources and paper chats. No XP: searching, reading, saving, "mark done" and chat give 0.
## Skill and modes
Skill switch and subskill on the three search tabs, theme only. No switch on a paper: the paper is the topic. No Practice/Test.
## If the merge is rejected
`/learn/resource-suggestor`, `/learn/trends` and `/learn/arxiv` stay separate pages, each with `?topic=`, the switch and "Explain this".
## Build
W06 in `../STEPS.md`. Guide: `../changes/learn.md`.
## Done when
- A linked topic is filled in on all three.
- Saved history and old paper links still work.
- The Tutor opens with a paper title.
- Nothing here writes a log entry.
## Discussion points
- Training app or not: not (suggested). Other option: "mark done" counts as a tick.
- "Read later" into the Reader: proposed in `../MERGE_MAP.md`. The guide gives no detail of what is passed.
## Decisions

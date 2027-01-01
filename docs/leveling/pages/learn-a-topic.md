# Learn a topic
Status: proposed merge G21
Address: `/learn/adaptive-tutor`
## Purpose
Open it to understand one topic, at the depth you need.
## What is inside
Tabs in `?tool=`, with one shared topic box.
- Explain (old `/learn/adaptive-tutor`): explains at your level, asks one question back, has "I get it". Keeps lessons and versions. Its prompt templates tab (`?tool=prompts`) stays.
- Key points (old `/learn/key-points`): main points, each expanded on request and ticked as understood. Keeps sessions.
- Course (old `/learn/course-builder`, `?session=`): an outline, then one chapter at a time. Writing a chapter marks it read. Keeps sessions.

"Go deeper" moves to the next tab with the topic: key points, explanation, course.
## Design
Tabs page. Phone: one column, next step under the result; Course keeps its "Up next" bottom bar. Desktop: as today, with the sticky course card.

```
[Key points | Explain | Course]
Topic: [______________]  [For Python | General]
 result
 [ Test yourself ]   Go deeper
```

Shared blocks: Tabs page, Skill switch, Finish panel, Handoff.
Main button: the tab's make action, then "Test yourself".
Empty: the form with examples and saved sessions.
Loading: name the step, keep the topic.
Error: "Try again"; saved sessions stay.
Done: Finish panel for Key points when every point is ticked.
## Flow
1. Type a topic once, or arrive with one.
2. Read, ask, tick.
3. Go deeper if wanted.
4. Test it on `/test-yourself/mcq`, then Review.
## Connections
- Comes from: `/learn/topic-suggestions` and other pages in `what-to-learn-next.md`, `/learn/roadmap` points (`learn-roadmap.md`), `/learn/knowledge-map` points (`learn-knowledge-map.md`), `/learn/trends` and `/learn/arxiv` (`sources.md`), quests and skill boards. Passes `?topic=`, `?skill=`, `?sub=`.
- Goes to: `/test-yourself/mcq` with topic, skill and subskill (`test.md`), "Test this chapter" carries the chapter title. Review (`review.md`) after mistakes.
- Reads: saved lessons and sessions, active skill, subskills.
- Writes: Key points with all points ticked is a tick (5 XP) and a learning note (suggested, not decided). Reading, chat, writing a chapter and "I get it" give 0.
## Skill and modes
Skill switch and subskill, starting in Skill mode, theme only. A lesson's follow-ups keep its mode; a course fixes it once the outline exists. No Practice/Test.
## If the merge is rejected
Three pages stay: `/learn/adaptive-tutor`, `/learn/key-points`, `/learn/course-builder`. Each reads `?topic=`, has the switch and offers "Test yourself". They link to each other for "Go deeper".
## Build
S05 connects Key points to MCQs and Review. Then W06. Guide: `../changes/learn.md`.
## Done when
- A topic typed once works in all three tabs.
- A lesson, key points or chapter leads to a test with nothing typed.
- Key points ticked gives one entry; reading gives none.
- Old sessions and prompt templates still open.
## Discussion points
- "I get it": no XP. Other option: a tick.
- Key points finish: all points ticked. Other option: no log at all, which S05 would not allow.
## Decisions

# What to learn next
Status: proposed merge G22
Address: `/learn/topic-suggestions`
## Purpose
Open it to choose what to study next.
## What is inside
Tabs in `?tool=`.
- What next? (old `/learn/topic-suggestions`): a shortlist with an "Up next" card. Keeps saved topics.
- Break down a topic (`?tool=subtopics`): one topic, or finished roadmap items, into ordered pieces.
- 80/20 (old `/learn/pareto-topics`, `/new`, `/<id>`): the few topics that matter most, with coverage and "keep" ticks. Keeps lists.
- Daily topic (old `/learn/topic-of-the-day`, `/<id>`, `/<id>/new`, `/<id>/<topicId>`): broad topics, today's topic with a task and a done box. Keeps the topic library.
## Design
Tabs page. One column on phone, links under each topic; on desktop links sit in the row.

```
[What next? | Break down | 80/20 | Daily]
[ Up next: <topic>        Learn it ]
 topic        Learn it · Break down · 80/20
```

Shared blocks: Tabs page, Skill switch, Handoff, Finish panel (small, daily tick).
Main button: "Learn it" on the next topic.
Empty: example subjects fill the first field; no lists offers a new one.
Loading: name the step, keep the input.
Error: "Try again"; saved lists stay.
Done: a daily tick shows a short Finish panel with "Test".
## Flow
1. Open, pick a tab.
2. Get or choose a topic.
3. "Learn it", or do today's task and tick it.
## Connections
- Comes from: menu, quests, agents that link to saved topics or lists. A handoff passes `?topic=` (breakdown tab, daily add dialog), `?field=` or `?topic=` on a new 80/20 list, `?add=` on daily, plus `?skill=` and `?sub=`.
- Goes to: `/learn/adaptive-tutor?topic=` (`learn-a-topic.md`); `/learn/topic-suggestions?tool=subtopics&topic=`; `/learn/pareto-topics/new?field=`; `/learn/topic-of-the-day?add=`; `/test-yourself/mcq` after a daily tick (`test.md`). All carry skill and subskill.
- Reads: saved topics, roadmaps finished items, lists, topic library.
- Writes: daily tick `learning:topic:<topicId>`, label "Topic of the day", area Knowledge, tick (5 XP). It also ticks the mirrored learning and general task; those must log nothing more (`tasks.md`). Ticking a suggestion or "keep" logs nothing.
## Skill and modes
Skill switch and subskill, theme only: on both topic tabs, new 80/20 list and "find more", adding and generating daily topics. Lists view has none. No Practice/Test.
## If the merge is rejected
`/learn/topic-suggestions`, `/learn/pareto-topics` and `/learn/topic-of-the-day` stay separate. `lib/handoffs.ts` keeps linking them, with "Learn it" added.
## Build
W06 in `../STEPS.md`; S01 and W07 for mirrored ticks. Guide: `../changes/learn.md`.
## Done when
- A suggested or kept topic opens the Tutor filled in.
- One daily task gives one entry wherever ticked.
- `/new`, `/<id>` and `?field=`, `?add=`, `?topic=` links work after redirects.
- General mode sends no skill name.
## Discussion points
- Which key wins for mirrored ticks: `learning:topic:<id>` (suggested, not decided).
- Is a ticked suggestion worth a tick? Current: no.
- Four tabs, the subtopic one included. Other option: keep it inside "What next?".
## Decisions

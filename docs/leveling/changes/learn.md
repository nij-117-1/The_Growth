# Change guide: Learn

- **Area:** planning, learning, choosing what is next, reading and sources. Routes: everything under `/learn`.
- **Common changes:**
  - No merge is approved. Every line in `../MERGE_DECISIONS.md` is empty, so each app keeps its page and is only connected.
  - Learning apps start in Skill mode. Where this guide says "switch yes", add the Skill switch with the subskill choice. Here the subskill is a theme: none of these pages moves a stage.
  - No page here has a Practice/Test switch. None of them is a test. Testing goes to MCQs through the Handoff.
  - Opening, reading or only chatting gives 0 XP. A tick gives 5 XP, at most 30 a day.
  - Record through `recordLearning` in `features/learning/lib/activity.ts` (source `learning`, area `knowledge`). It does not pass a skill, so S02 and S04 must settle which skill gets the XP.
  - Training pages accept `?topic=` (at most 200 characters), `?skill=` and `?sub=`.
  - Only training apps send Time beats. The hub pages do not.
  - W06 also asks for a learning note with each finished piece of work.
  - The layout `app/(authenticated)/learn/layout.tsx` already remounts on a skill switch and sets phone and tablet touch sizes. Keep both.
  - "Today" lines come from the route files, actions and searches of the components. Large components were not read in full.

## /learn — Learn hub

- Today: shows the active subject, recent pages from this device, and the subject picker. Buttons go to the tool finder and saved sessions.
- Code: `app/(authenticated)/learn/page.tsx`, `RecentLearning.tsx`, `features/master-subject/components/master-subject-picker`.
- Loop: none.
- XP: none, it is a menu.
- Skill: no switch or subskill. Practice/Test no.
- Merge: none in `../MERGE_DECISIONS.md`. `../MERGE_MAP.md` part E would retire it for Train and Skills, only if the owner agrees.
- Change:
  - [ ] Nothing before S12.
  - [ ] If retired in S12: redirect in `next.config.ts`, and move the links to `/learn` (for example `features/reader/components/LibraryView.tsx`, `features/learning/milestones/components/MilestonesPage.tsx`) to `/skills`.
  - [ ] Before that, make sure `/skills` can choose the active skill.
- Design: Choose-first page style if kept. Phone: one column. Desktop: as today.
- Step: S12.
- Done when: old links reach a working page in one redirect, and choosing a skill still works.

## /learn/tools — Tool finder

- Today: a searchable list of Learn tools.
- Code: `app/(authenticated)/learn/tools/`, `features/learning/lib/learning-sections.ts`, `tool-goals.ts`.
- Loop: none.
- XP: none, it is a menu.
- Skill: no switch or subskill. Practice/Test no.
- Merge: none. Part E of the merge map would retire it, only if the owner agrees.
- Change:
  - [ ] S12: group the tools under Train, then redirect. `config/navigation-areas.ts` uses it as the Learn home, so update that too.
  - [ ] Keep the goal words and keywords in the new search.
- Design: none of the shared blocks. DESIGN.md decides the Train list.
- Step: S12.
- Done when: every tool listed here can be found from Train or search.

## /learn/sessions — My Sessions

- Today: one list of saved skill trees, How to Be 1% paths and courses, with buttons to start new ones, including explainer chats.
- Code: `features/learning/sessions-hub/` (`lib/collect.ts`, `types.ts`, `components/SessionsHub.tsx`).
- Loop: none.
- XP: none, it is a list.
- Skill: no switch or subskill. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Keep. S12 decides where it hangs in the new menu.
  - [ ] Add `?skill=` to the "new" links when opened in Skill mode.
- Design: Tabs page not needed. Phone and desktop as today.
- Step: S12.
- Done when: all three kinds of saved work open from here after the menu change.

## /learn/roadmap — Plan

- Today: three tabs: Roadmaps, Daily Plan, What To Do Now.
- Code: `features/learning/roadmap/components/PlanHubPage.tsx`, `features/learning/guides/components/pages/DailyPlanPage.tsx`, `features/learning/what-to-do-now/`.
- Loop: Plan.
- XP: none for making a plan. Ticks are recorded on the detail page.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Add the Skill switch to the create form and both other tabs (`CreateRoadmapForm.tsx`, `DailyPlanPage.tsx`, `WhatToDoNowPage.tsx`).
  - [ ] Read `?topic=` into the create form.
  - [ ] Handoff after creating: open the first open point in Adaptive Tutor.
- Design: Tabs page, Skill switch, Handoff. Phone: tabs scroll sideways. Desktop: as today.
- Step: W06 (switch needs S04C, S04D).
- Done when: a link with a topic fills the form, and General mode sends no skill name.

## /learn/roadmap/[id] — One roadmap

- Today: a list and mind map of points. Points are ticked, renamed and broken down. A card shows what is next.
- Code: `features/learning/roadmap/components/RoadmapDetailPage.tsx`, `NextUpCard.tsx`, `actions/node-ops.ts`.
- Loop: Plan.
- XP: tick, key `learning:roadmap:<id>:<path>`, label "Roadmap point". Unticking removes it. Already done.
- Skill: switch yes for breaking down points, subskill yes. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Keep the log call in `toggleNodeAction`. Use the same key from chat (S01A).
  - [ ] Add "Learn this" and "Test this" to `NextUpCard.tsx`, using the Handoff.
  - [ ] After a tick, show a small version of the Finish panel (see Open questions).
- Design: Finish panel, Handoff. Phone: buttons stacked in the next-up card. Desktop: side by side.
- Step: S01A for chat ticks, W06.
- Done when: one tick gives one entry from screen or chat, and "Learn this" opens the Tutor with the point filled in.

## /learn/knowledge-map — Maps & Skills

- Today: two tabs: Knowledge Maps and Skill Trees.
- Code: `features/learning/knowledge-map/components/MapsHubPage.tsx`, `features/learning/skill-architect/components/SkillTreeListPage.tsx`.
- Loop: Plan.
- XP: none, it lists and creates.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Add the Skill switch to creating a map.
  - [ ] Read `?topic=` to fill the new map's subject.
- Design: Tabs page, Skill switch. Phone and desktop as today.
- Step: W06.
- Done when: both tabs open from their own address and a linked topic is filled in.

## /learn/knowledge-map/[id] — Map editor

- Today: grow, explain and edit one map, with a tutor chat per point. A point links to the Tutor, How to Be 1%, Topic of the Day and Memory Quiz.
- Code: `features/learning/knowledge-map/components/KnowledgeMapEditor.tsx`, `components/node/`, `actions/`.
- Loop: Plan.
- XP: none today, and none added. Editing and chat give 0. A map point is never a task.
- Skill: switch yes (chat and break down), subskill yes. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Add the Skill switch beside the map's tutor guide.
  - [ ] In `components/node/ActionsTab.tsx`, add "Test this" (MCQs) and build all links with the Handoff helper, carrying skill and subskill.
- Design: Handoff, Skill switch. Phone: in the point panel. Desktop: as today.
- Step: W06.
- Done when: every link from a point opens with the point filled in, and editing adds no log entry.

## /learn/skill-architect/new — New skill tree

- Today: a form that makes a level-by-level skill tree for a topic.
- Code: `features/learning/skill-architect/components/SkillTreeCreatePage.tsx`, `actions/generate.ts`.
- Loop: Plan.
- XP: none, making a plan is not work done.
- Skill: switch yes, subskill choice yes ("Whole skill" fits a tree best). Practice/Test no.
- Merge: none.
- Change:
  - [ ] Add the Skill switch and read `?topic=`.
  - [ ] F2 reads saved trees to suggest subskills. Nothing is needed on this page for that.
- Design: Skill switch. One column on phone, form and examples on desktop, as today.
- Step: W06.
- Done when: a linked topic is filled in and a tree saves as before.

## /learn/skill-architect/[id] — One skill tree

- Today: shows levels, ticks root skills off, and updates the tree from a progress note.
- Code: `features/learning/skill-architect/components/SkillTreeDetailPage.tsx`, `SkillProgressPanel.tsx`, `actions/progress.ts`.
- Loop: Plan.
- XP: tick, key `learning:skill-tree:<id>:<skill>`, label "Skill tree step". Already done. The AI progress update records nothing.
- Skill: switch yes for the AI update, subskill choice yes. Practice/Test no.
- Merge: none. The skill record (S08) has a Skill tree tab; this page stays unless G02 says otherwise.
- Change:
  - [ ] Keep the log calls. Use the same keys from chat (S01A).
  - [ ] Add "Learn this" and "Test this" for the next skill, using the Handoff.
  - [ ] Link back to the skill record.
- Design: Handoff, Finish panel (small). Phone: progress first. Desktop: two columns, as today.
- Step: S01A, W06, S08.
- Done when: a tick gives one entry and the next skill can be studied without typing it.

## /learn/milestones — Milestones

- Today: "can do" milestones with evidence and a portfolio.
- Code: `features/learning/milestones/` (`components/MilestonesPage.tsx`, `actions.ts`).
- Loop: Prove.
- XP: tick (`self`) when achieved, key `milestone:<id>`, label "Milestone". Removed when undone.
- Skill: no switch (it is already per skill), subskill no. Practice/Test no.
- Merge: G02, only if approved.
- Change:
  - [ ] Record chat status changes with the same key (S01A).
  - [ ] S07: reached milestones count as good results for physical and creative trials, and give targets for evidence trials.
  - [ ] S08: show them on the skill record. If G02 is yes, make this the Milestones tab and redirect.
  - [ ] Fix `logMilestone`: it takes the day from UTC. Use `dateKey` as other learning entries do.
- Design: Finish panel (small) on achieving. Phone and desktop as today, or a Tabs page on the skill record.
- Step: S01A, S07, S08.
- Done when: one achievement gives one entry on the right day, and it shows on the skill record.

## /learn/tasks — Learning Tasks

- Today: two tabs: My Tasks (a per-skill task list) and Task Guide (AI feedback and new tasks).
- Code: `features/learning/learning-tasks/` (`components/TasksHubPage.tsx`, `LearningTaskListPage.tsx`, `actions.ts`).
- Loop: Practise.
- XP: none today. Add: tick, 5 XP, key `learning:task:<id>`, removed when unticked.
- Skill: switch yes for Task Guide, subskill yes. Practice/Test no.
- Merge: G05, only if approved.
- Change:
  - [ ] In `saveLearningTaskList` (`actions.ts`), compare old and new lists and call `recordLearning` for done and undone.
  - [ ] A task copied from Topic of the Day must not be counted again.
  - [ ] Add "Test this" or "Learn this" on a task, using the Handoff.
  - [ ] If G05 is yes: show this as a tab on `/tasks` with its own store, and Today counts open items.
- Design: Tabs page, Handoff. Phone: row actions under the title. Desktop: as today.
- Step: W07.
- Done when: tick, untick, tick gives one entry, and a topic ticked anywhere counts once.

## /learn/tasks/new — Generate tasks

- Today: a form where the AI suggests tasks and you keep some.
- Code: `features/learning/learning-tasks/components/GenerateTasksPage.tsx`, `actions.ts`.
- Loop: Plan.
- XP: none, adding a task is not work done.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G05, only if approved.
- Change:
  - [ ] Add the Skill switch and read `?topic=`.
- Design: Skill switch. One column on phone, as today on desktop.
- Step: W07.
- Done when: kept tasks appear in My Tasks and nothing is logged.

## /learn/adaptive-tutor — Adaptive Tutor

- Today: explains at your level, asks one question back, and has "I get it". A second tab holds prompt templates.
- Code: `features/learning/tutor/components/pages/`, `components/results/TutorResult.tsx`, `actions/explain.ts`.
- Loop: Learn.
- XP: none today. Reading and chat give 0. "I get it" is a self-claim (see Open questions).
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G21, only if approved.
- Change:
  - [ ] Add the Skill switch; keep it for follow-ups of the same lesson.
  - [ ] After "Check my answer" or "I get it", offer "Test" (MCQs) with the topic. `?topic=` already works.
  - [ ] If G21 is yes: home of "Learn a topic", one topic box for all three tabs, "Go deeper" moves on with the topic.
- Design: Skill switch, Handoff, Finish panel if it records work. Phone: next step under the lesson. Desktop: as today.
- Step: W06.
- Done when: a lesson leads to a test on the same topic with nothing typed.

## /learn/key-points — Key Points

- Today: main points of a topic, each expanded on request and ticked as understood. Saved sessions.
- Code: `features/learning/key-points/components/`, `actions/key-points.ts`, `app/(authenticated)/learn/key-points/page.tsx`.
- Loop: Learn.
- XP: none today. S05 needs it in the log (see Open questions).
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G21, only if approved.
- Change:
  - [ ] Read `?topic=` and skip the session list for a linked topic, as the Tutor does (it reads none today).
  - [ ] Add the Skill switch.
  - [ ] Add a server action that records the finished topic and writes the learning note.
  - [ ] Finish panel when every point is ticked (`KeyPointsResult.tsx`), with "Test yourself" as the next step. Offer it quietly before that too.
- Design: Skill switch, Finish panel, Handoff. Phone: next step in the bottom of the result. Desktop: beside the progress.
- Step: S05, then W06.
- Done when: a topic typed once goes to MCQs and then Review, and all of it is in the log.

## /learn/course-builder — Course Builder

- Today: an outline, then one chapter at a time. Writing a chapter marks it read. Saved sessions, `?session=`.
- Code: `features/learning/course-builder/`.
- Loop: Learn.
- XP: none. Reading gives 0.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G21, only if approved.
- Change:
  - [ ] Read `?topic=` into the form.
  - [ ] Add the Skill switch, fixed per course once the outline exists.
  - [ ] Under each chapter add "Test this chapter" (Handoff to MCQs).
- Design: Skill switch, Handoff. Phone: in the "Up next" bottom bar. Desktop: in the sticky card.
- Step: W06.
- Done when: a chapter can be tested with its title carried over.

## /learn/how-to-be-1-percent — How to Be 1%

- Today: a coach chat, a 4-week plan, and one daily action with "I did it today".
- Code: `features/learning/one-percent/` (`actions/one-percent.ts`, `components/TodayCard.tsx`).
- Loop: Practise.
- XP: none today. Add: tick, 5 XP, key `learning:one-percent:<id>:<day>`, removed on undo.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Call `recordLearning` in `setOnePercentPracticeAction`.
  - [ ] Finish panel (small) after the tick.
  - [ ] Accept `?topic=` as well as the `?field=` it reads today.
- Design: Finish panel, Skill switch. Phone: panel under Today's practice. Desktop: same place.
- Step: W06.
- Done when: tick and undo add and remove one entry.

## /learn/topic-suggestions — Next Topics

- Today: two tabs: a shortlist of what to study next, and breaking a topic into pieces.
- Code: `features/learning/topic-suggestions/`, `features/learning/subtopic-lister/`.
- Loop: Plan.
- XP: none today. Ticking a topic as studied records nothing.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G22, only if approved.
- Change:
  - [ ] Add a "Learn it" link (Tutor) to `components/TopicHandoffs.tsx` and `lib/handoffs.ts`, carrying skill and subskill.
  - [ ] Add the Skill switch to both tabs. `?topic=` already fills the breakdown tab.
  - [ ] If G22 is yes: this is the home, with 80/20 and Topic of the Day as tabs.
- Design: Tabs page, Handoff. Phone: links under each topic. Desktop: in the row.
- Step: W06.
- Done when: a suggested topic opens the Tutor without typing.

## /learn/topic-suggestions/new: redirect to `/learn/topic-suggestions`, no change.

## /learn/pareto-topics — 80/20 lists

- Today: saved lists of the few topics that matter most in a field.
- Code: `features/learning/pareto-topics/components/ParetoListsView.tsx`.
- Loop: Plan.
- XP: none, it is a list.
- Skill: no switch or subskill here (they sit on the new form and detail). Practice/Test no.
- Merge: G22, only if approved.
- Change:
  - [ ] Nothing beyond the redirect if G22 is yes.
- Design: Tabs page if merged. Otherwise as today.
- Step: W06.
- Done when: lists open as before.

## /learn/pareto-topics/new — New 80/20 list

- Today: a form (field and aim). The list is saved when topics come back. `?field=` fills it.
- Code: `features/learning/pareto-topics/components/ParetoNewView.tsx`, `actions.ts`.
- Loop: Plan.
- XP: none, making a plan is not work done.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G22, only if approved.
- Change:
  - [ ] Also accept `?topic=`.
  - [ ] Add the Skill switch.
- Design: Skill switch. One column.
- Step: W06.
- Done when: both `?field=` and `?topic=` fill the form.

## /learn/pareto-topics/[id] — One 80/20 list

- Today: topics with coverage, "keep" ticks, find more, and links to break down or study daily.
- Code: `features/learning/pareto-topics/components/ParetoListDetail.tsx`.
- Loop: Plan.
- XP: none. "Keep" is a choice, not work.
- Skill: switch yes for "find more", subskill yes. Practice/Test no.
- Merge: G22, only if approved.
- Change:
  - [ ] Add "Learn it" to each topic through `TopicHandoffs`, and make the first kept topic the main next step.
- Design: Handoff. Phone: links in the card. Desktop: same.
- Step: W06.
- Done when: a kept topic opens the Tutor filled in, and ticking "keep" logs nothing.

## /learn/topic-of-the-day — Broad topics

- Today: a list of broad topics to get daily topics in. `?add=` opens the add dialog.
- Code: `features/learning/topic-of-the-day/components/TopicOfTheDayList.tsx`, `actions.ts`.
- Loop: Plan.
- XP: none here. The daily tick is described below.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G22, only if approved.
- Change:
  - [ ] Accept `?topic=` like `?add=`.
  - [ ] Add the Skill switch to adding a broad topic.
- Design: Skill switch. Cards in one column on phone.
- Step: W06.
- Done when: a handed-over topic opens the add dialog with its name.

## /learn/topic-of-the-day/[id] — One broad topic

- Today: today's topic with its task and a done box, plus earlier topics.
- Code: `features/learning/topic-of-the-day/components/BroadTopicView.tsx`, `TodayPanel.tsx`, `DoneCheckbox.tsx`, `actions.ts`.
- Loop: Learn.
- XP: tick, key `learning:topic:<topicId>`, label "Topic of the day". Already done. It also ticks the mirrored learning task and general task.
- Skill: switch yes when generating, subskill yes. Practice/Test no.
- Merge: G22, only if approved.
- Change:
  - [ ] Keep `setTopicDoneAction` as the one record. Mirrored tasks must not add a second entry (S01, W07).
  - [ ] Finish panel (small) after the tick, with "Test" as the next step.
- Design: Finish panel, Handoff. Phone: under today's card. Desktop: same.
- Step: W06.
- Done when: one daily task gives one entry, wherever it was ticked.

## /learn/topic-of-the-day/[id]/new — New daily topic

- Today: a form that generates a topic inside the broad topic.
- Code: `features/learning/topic-of-the-day/components/TopicOfTheDayForm.tsx`.
- Loop: Plan.
- XP: none, generating is not work done.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G22, only if approved.
- Change:
  - [ ] Add the Skill switch.
- Design: Skill switch. One column.
- Step: W06.
- Done when: General mode sends no skill name.

## /learn/topic-of-the-day/[id]/[topicId] — One daily topic

- Today: the topic's content with the done box.
- Code: `features/learning/topic-of-the-day/components/TopicDetail.tsx`.
- Loop: Learn.
- XP: the same tick and key as the broad topic page.
- Skill: switch yes if it regenerates (not checked), subskill yes. Practice/Test no.
- Merge: G22, only if approved.
- Change:
  - [ ] Finish panel and "Test" Handoff next to the done box.
- Design: Finish panel, Handoff. Phone: at the end of the content. Desktop: same.
- Step: W06.
- Done when: ticking here and on the broad page gives one entry.

## /learn/resource-suggestor — Resources

- Today: suggests courses, books and articles. Each can be saved or marked done. Has history.
- Code: `features/learning/resource-suggestor/`.
- Loop: Learn.
- XP: none today. Finding and saving give 0. "Mark done" records nothing (see Open questions).
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G23, only if approved.
- Change:
  - [ ] Read `?topic=` and add the Skill switch.
  - [ ] Quiet next step on a finished resource: "Test yourself".
  - [ ] If G23 is yes: home of Sources with Trends and arXiv as tabs, and "Read later" opens the Reader.
- Design: Skill switch, Handoff. Tabs page if merged. Phone: one column.
- Step: W06.
- Done when: a linked topic is filled in and saved history still opens.

## /learn/trends — Trends and news

- Today: searches recent news on a topic, with an AI summary and links.
- Code: `features/learning/trends/`.
- Loop: Learn.
- XP: none. Reading gives 0.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G23, only if approved.
- Change:
  - [ ] Read `?topic=` and add the Skill switch.
  - [ ] Quiet next step: "Explain this" (Tutor) with the topic.
- Design: Skill switch, Handoff. One column.
- Step: W06.
- Done when: a linked topic is filled in and nothing is logged.

## /learn/arxiv — arXiv search

- Today: finds papers for an interest and keeps a reading list.
- Code: `features/learning/arxiv/components/pages/ArxivSuggestPage.tsx`, `ReadingList.tsx`, `actions/arxiv.ts`.
- Loop: Learn.
- XP: none. Searching gives 0.
- Skill: switch yes, subskill yes. Practice/Test no.
- Merge: G23, only if approved.
- Change:
  - [ ] Read `?topic=` and add the Skill switch.
- Design: Skill switch. Tabs page if merged.
- Step: W06.
- Done when: a linked topic is filled in.

## /learn/arxiv/paper/[...id] — One paper

- Today: abstract, PDF, and a chat about the paper.
- Code: `features/learning/arxiv/components/pages/ArxivPaperPage.tsx`, `components/chat/PaperChatPanel.tsx`.
- Loop: Learn.
- XP: none. Reading and chat give 0.
- Skill: no switch (the paper is the topic), subskill no. Practice/Test no.
- Merge: G23, only if approved.
- Change:
  - [ ] Quiet next step: "Explain this" with the paper title as topic.
  - [ ] Keep this address if G23 is yes.
- Design: Handoff. Phone: in the Paper view. Desktop: in the header.
- Step: W06.
- Done when: the Tutor opens with the title, and old paper links still work.

## /learn/reader — Margin library

- Today: PDFs of the active subject. Adding needs an active subject.
- Code: `features/reader/components/LibraryView.tsx`, `lib/store.ts`.
- Loop: Learn.
- XP: none, it is a library.
- Skill: no switch (documents belong to a subject), subskill no. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Nothing, beyond updating the `/learn` link if that page is retired (S12).
- Design: none of the shared blocks. As today.
- Step: W06.
- Done when: documents list and open as before.

## /learn/reader/[id] — Reader

- Today: read and mark up a PDF, ask about it, save words. Progress and marks are saved.
- Code: `features/reader/components/ReaderView.tsx`, `ReaderPanel.tsx`, `actions/reader.ts`.
- Loop: Learn.
- XP: none today. Reading gives 0. There is no finish point (see Open questions).
- Skill: no switch (the document has its subject), subskill no. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Quiet action in the panel: "Test me on this chapter", a Handoff with the chapter title.
  - [ ] If a finish is agreed, add a small checked action with a fixed label, as STEPS.md says for the Reader. Never log the document name.
- Design: Handoff. Finish panel only if a finish exists. Phone: in the panel sheet (not checked). Desktop: in the side panel.
- Step: W06.
- Done when: the test opens with the chapter title, and turning pages logs nothing.

## Open questions

- What is finished work in Key Points? S05 needs a log entry. Suggestion: all points ticked, as a tick (5 XP).
- Do "I get it" (Tutor), a ticked Next Topic, a resource marked done, or a finished PDF count as ticks, or nothing? W06 says every training app must log.
- Are Sources (Resources, Trends, arXiv) and Margin training apps? If not, they need no Finish panel.
- Should a tick show the full Finish panel or one short line? A full panel per tick would be noisy.
- In General mode, where do saved roadmaps, tasks and topics go? They are stored per subject today.
- Topic of the Day mirrors into two task lists. Which key wins once S01 and G05 log task ticks?
- The loop stages for Milestones (Prove), 1% and Learning Tasks (Practise) are my reading. `loop.ts` (S04) should confirm.

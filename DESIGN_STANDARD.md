# Design standard and feature plan

Status: draft v0.2. This is a living document. Each change is added to the change log at the end, with the date.

Scope: the apps of the Growth app (learning, practice, gym, notes, tools and the other areas), the skills (master subjects) they belong to, the activity log, time on the app, and scoring.

Out of scope: agents. Agents have their own standard in `AGENT_DESIGN_STANDARD.md`, and their features are listed in `AGENT_BUILDER_FEATURES.md`. This document refers to agents only where an app's data or scoring depends on them, and that is marked.

## 1. Purpose

Set one standard that every app follows, so that:

- every app page looks professional and is checked for UI and UX before it ships,
- every app has test cases that are generated and then validated,
- the user can see which skill an app page belongs to, and how much time they spend on that skill and on each app,
- effort and progress are scored in a way that is fair, explainable, and based on the activity log.

## 2. Current state (checked in the code)

What already exists:

- **Activity log** (`webui/src/features/activity-log`): records completed work with a `key`, `day`, `area`, `proof` (`measured`, `session`, `self`), and an optional `masterSubjectId`. Shown as Classic or Quest view at `/growth/log`.
- **XP and levels** (`activity-log/lib/xp.ts`): XP is calculated from the log when read, not stored. Values: measured 30, session 20, self 5 (self capped at 30 per day). Levels follow `50 * level * (level - 1)`.
- **Skills** (master subjects): each user has their own skills. The skill workspace has focus, board, progress, and starter packs.
- **Sessions** (`webui/src/features/sessions`): saved working sessions per tool. A possible base for linking time to a tool.

What does not exist yet (gaps):

- No time-on-app tracking. Nothing measures how long a user is on the app, on an app, or on a skill.
- Scoring exists only for completed items recorded in the activity log. Time spent is not scored.
- No app-level UI/UX review or test-case step is part of the build process.

Layout audit (2026-12-30):

Measured on an empty account at 1920 by 1080 and 1366 by 768. 190 pages were measured. Pages that need a saved item, and addresses that redirect, were left out. "Width used" is the distance from the leftmost to the rightmost visible content, against the space beside the sidebar. It does not count gaps inside that span.

- At 1920, 42 pages used less than 55% of the width, and 32 more used 55% to 74%.
- At 1366, 34 pages used less than 75%.
- `globals.css` sets `max-w-5xl`, `max-w-6xl` and `max-w-7xl` to no limit. `max-w-2xl` and `max-w-3xl` still apply. So a page is usually either full width or a thin column.
- Some thin columns are not centred, which leaves one large empty side (My Path, Idea Gym, Agents by skill).
- Some titles sit at the left edge while the content below is centred (Debate, Chat rooms).
- Session pages show two headings and two descriptions, then a table with one empty "New session" row.
- Two defects, both fixed on 2026-12-30: the Reminders example chips did not wrap, and Challenge Giver showed the "choose a skill" message twice.

Not checked in that audit: filled results, pages that need a saved item, dark mode, keyboard use, and phone layout. It ran with no skill selected, so some pages showed only a "choose a skill" message.

Not checked yet:

- Whether app pages show the active skill in their header. This needs a look at the page headers before the badge rule in section 3.1 can be marked as a gap or as done.

## 3. Standard for every app

Each app page must pass these checks before it is marked ready.

### 3.1 Identity and layout

- The app's **title is the page header**, directly under the top navbar.
- The **navbar shows the skill the page belongs to**, as a badge (for example "Skill: Python"). A page with no skill shows "General".
- The header shows one line of purpose below the title.
- Every page works on phone and desktop. Design for the desktop first, then adapt to the phone. Follow `screen-fix` for the layout and `mobile-fix` for phone checks.

#### 3.1.1 Page types

Every feature page is one of these five. Pick by what the person does on it. Picture of four of them: `docs/mockups/feature-layouts.html`.

##### Run: fill in a form, read a result

Examples: Resource suggestor, Vision, Ingredients, Visual feedback.

- Two columns: inputs 380px, result takes the rest.
- Use `ExplainerPageShell`, which already does this.
- The result column shows an example while empty.

Variant, `ExplainerPageShell layout="workspace"`: for a Run page where the result is a long activity, such as a chat. So far only Debate uses it (adopted design below). It is an option, not the default.

- The page fills the space under the navbar. A title bar holds the session switcher and draft actions, and the description sits behind an info button.
- Before a result, the form is one centred column.
- With sessions, a result replaces the form, and "New <label>" in the title bar starts again.
- Wrap the page in `ToolSessions` without `picker`, so it opens on the last used session.

##### Stage: do one focused activity

Examples: drills, timers, games, Idea Gym, Mixer, Pause.

- A centred block of at most 77.5rem: the activity (up to 56rem) and a 320px side panel.
- The side panel holds history, settings, tips or progress. It drops below the activity when there is no room.
- With nothing to put in the side panel, centre the activity alone, with its title inside the same column.

##### Document: settings, long forms, long reading

Examples: Account, AI settings, Calculators.

- A block of at most 64rem, centred.
- Group headings and help sit in a left column (16rem), fields on the right (up to 42rem).
- Short independent cards may sit two across.

##### Collection: browse or manage many things

Examples: tool lists, saved sessions, Milestones, Chat rooms.

- Full width.
- Cards use `grid-cols-[repeat(auto-fill,minmax(18rem,1fr))]`, so no page sets its own column count.
- A table is used only when there are at least two columns worth comparing.

##### Workspace: a canvas, editor or chat

Examples: maps, Margin Reader, agent chat, Notes.

- Full width and full height below the navbar. Panes scroll, not the page.

`FeaturePage` in `webui/src/features/common/components/feature-page.tsx` builds the Stage type. The other types do not have a component yet.

#### 3.1.2 Layout rules for every type

1. One container per page. The header and the content share the same left and right edges.
2. Do not use a narrow centred column for a Collection or Run page.
3. Header: one `h1`, one line of purpose, actions on the right. Use `PageHeader` from `features/common`.
4. One title per page. A component inside the page does not add a second title or description.
5. Say a message once.
6. The main action is visible at 1366 by 768 without scrolling.
7. An empty state is at most 15rem tall and offers the next action.
8. Do not show a list with only one item to pick. Open the item, and keep a way back to the list.
9. Switch columns by the width of the container (`@container`), not the window, because the sidebar changes the space available.
10. No sideways scrolling. Rows of chips and buttons use `flex-wrap`.
11. Do not use `max-w-5xl`, `6xl` or `7xl`. They do nothing here.
12. Sizes: 1.5rem between blocks, 1rem inside a card.

Accessibility, touch sizes and states follow this document and `webui/AGENTS.md`.

#### 3.1.3 Layout checks before a page is ready

- The page names its type.
- At 1920 by 1080: no empty side larger than the other by more than 10rem, unless the side holds a panel.
- At 1366 by 768: title, main input and main action are visible.
- At 390 wide: one column, no sideways scrolling.
- Checked with no data and with a lot of data.

### 3.2 UI and UX validation (required)

Run the `screen-fix` skill on each app page. Record the result in the review file. A page marked `Adopted design` is not failed or changed back for differing from house style; accessibility, keeping input and data, and not misleading the user still apply.

Minimum checks:

- layout and hierarchy: the title, the skill badge, and the main action are easy to find,
- states: empty (with a real example), loading, error, and success,
- accessibility: WCAG 2.2 AA (labels, contrast, keyboard, focus),
- AI trust: any AI output is labelled, and the page says what data goes to the model,
- phone: no sideways scrolling, touch targets of at least 44px.

Status for each page: `Pass`, `Partial`, or `Not checked`, with the file evidence.

#### 3.2.1 Adopted designs

Debate (`/communicate/debate`), 2026-12-30. It differs from the rules above on purpose:

- The description is behind an info button, not on a line below the title.
- It uses the workspace variant of Run: no two columns and no example result.
- The debate has a match header (topic, both sides, whose turn), arguments grouped in rounds, and the input as a footer.
- The verdict is a scoreboard: winner, both scores with bars, then the reasons.

Checked by screenshot at 1366 and 390 wide, light and dark, with made-up data. The full `screen-fix` review (keyboard, contrast, screen reader) has not been run.

### 3.3 Test cases (required)

For each app:

1. Generate test cases with the `test-automation` skill (the testing skill in this app's skill list). Cover: the happy path, the skill rule (an item saved under one skill does not appear under another), the empty state, and the error path.
2. Validate the cases: run them, and check that each case fails when the behaviour it checks is broken.
3. Keep the cases next to the code (`*.test.ts`), written with `node:test`. The webui has no test script. Run a file from `webui/` with `node -e "require('jiti')(process.cwd())('./src/path/to/file.test.ts')"`, as `webui/AGENTS.md` says. For UI flows, use Playwright through `test-automation`.

A feature is not ready until its cases pass and the UI review has no open `Missing` items.

### 3.4 Data isolation

- Every app record and every activity entry is stored per user (`username` from `validateIdentity()`).
- Records are scoped to the active skill with `inMasterSubjectScope`. An item saved under one skill does not show under another, unless the app says it is shared.
- Some data is shared across skills on purpose, such as the profile. Each app must say which of its data is shared, and why.

## 4. Time on the app (proposed)

Goal: know how long each user spends on the app, on each app, and on each skill, and show it in the activity log.

Proposed behaviour:

- **Measure:** while the tab is visible and the user is active, the browser sends a heartbeat about every 30 seconds. The server adds at most one interval per heartbeat, so a closed tab cannot inflate time.
- **Idle cut-off:** no input for 2 minutes stops the clock.
- **Skill and app:** time is tagged with the skill of the page (master subject) when there is one, and with the app. Pages with no skill go to "General".
- **Log:** when a visit ends, or when the user comes back and signs in, the server writes one entry per skill per day with the total minutes. The key is `time:<skillId>:<day>`, so re-running it does not double-count. This uses the existing `recordActivity` store with the same key rules.
- **Show:** the activity log shows total time, and time per skill and per app, per day and per week.
- **Privacy:** store durations only. Never store what the user typed or which items they opened.

Open question: should the log write time when the visit ends, or only at the next login? Ending the visit is more accurate. Waiting for the next login is simpler and needs less code.

## 5. Scoring

### 5.1 Principles

- A score must be explainable: the user can see which action gave which points.
- It is calculated from the log when read, as `xp.ts` already does. Changing a value does not rewrite history.
- Effort counts, but time alone must not be the main score. Time can be gamed, so it has a daily cap.
- Each skill has its own score, and there is also a total across skills.

### 5.2 Which features should have scoring

Recommended (score them):

- skill practice and learning tasks (measured completion: a test passed, a topic finished),
- gym, habit, and practice logs (measured by the entry),
- milestones and the one-percent tasks (measured progress).

Recommended with care (show time, but score only the output):

- notes, reader, and the mind map: count finished items, not minutes spent,
- the time-on-app tracking in section 4: scores at most a small capped amount per day.

Do not score:

- money, health data, and personal notes: a score here could push people into unhealthy behaviour or expose private data,
- writing and prompts: scoring the words people write makes them write for the score, not for themselves.

Agents are not scored by this standard. If that changes, the rule goes in `AGENT_DESIGN_STANDARD.md` first.

### 5.3 Proposed values for time

- 1 XP per 10 minutes on a skill, at most 20 XP per skill per day.
- This is labelled `session` proof in the existing XP table, so the rule is the same as for other sessions.

These numbers are a starting point. Change them in `xp.ts` only, with tests.

## 6. Build order

1. Add the skill badge and the title header to every app page (small, visible, low risk). First check the current page headers (section 2).
2. Run the UI/UX review on each app page and record the status (section 3.2).
3. Write test cases for the app rules (section 3.3).
4. Add time tracking with heartbeat and the log entry (section 4).
5. Show time per skill and per app in the activity log.
6. Add scoring for the features marked "score" in section 5.2, one at a time, each with tests.

Layout work (section 3.1), in order:

1. Try `FeaturePage` on Idea Gym and Idea Mixer, and open the only session on Debate. Done on 2026-12-30, waiting for the owner's decision. Debate has since moved to the workspace variant (section 3.2.1).
2. If accepted, turn on `openOnlySession` for the other session pages and update their Playwright specs (about 30 files expect the list).
3. Move the other Stage pages, then add the Document type and move those pages.
4. Add an automated width and overflow check to the Playwright tests.

## 7. Questions for the owner

1. Is "testcase skill" the `test-automation` skill? If you meant another skill, name it.
2. Should time be written when the visit ends, or only at the next login?
3. Is the daily time cap of 20 XP per skill right?
4. Should pages with no skill ("General") count towards any skill's score? The default proposal is no.

## 8. Change log

- 2026-12-27: first draft. Covers the app standard, time tracking, scoring, and build order.
- 2026-12-27: checked the agent claims against the code. Fixed the test command (webui uses `node:test` through jiti, not `tsx --test`), the shared-data rule, the agent-scoring line (marked as a proposal), and the missing skill badge in the chat header.
- 2026-12-27: moved the twelve Communicate apps under `/communicate/<app>` (Say It Straight, Extempore, Hard conversation, Confidence, Debate, Negotiation, Executive EQ, Joke Coach, Flattery Trainer, Everyday Conversations, Real situations, Chat rooms). Each app's route folder moved with its sub-pages. Feature code stayed in place, except for the address links and small standard fixes inside each app's own files. Old addresses redirect permanently in `next.config.ts`. A new `communicate/layout.tsx` gives the apps the Communicate sidebar and the phone touch sizes that their old Practice, Mind Gym, My Path and People layouts gave them. Each page was checked by reading against sections 3.1 and 3.2. Not checked in a browser. Follow-up the same day, all resolved in code (not yet checked in a browser):
  - Phones: the shared explainer shell keeps the form on screen during a run. The progress box and "Stop waiting" show above the inputs, and the result opens only when the run succeeds.
  - Picker apps: the "All sessions / Working in" row moved into the navbar, so the app's title is the first heading on the page. The session list now shows the app's name as its heading (new `title` prop on `ToolSessions`, set on the six Communicate pages that use it).
  - Skill badge: a read-only "Skill: <name>" badge (or "General") under the brand on app pages, showing the active skill.
  - Executive EQ: the meeting view now shows the app name above the scenario title.
  - Negotiation: the purpose line is one sentence.
  - Say It Straight: amber colours changed to the theme warning token, and spinners respect reduced motion.
  - Confidence Builder sub-pages: the app name is the first line (the back link), so no change beyond the earlier work.
- 2026-12-27: moved the nine Test yourself apps under `/test-yourself/<app>`: MCQs (`mcq`), Performance Grader (`grader`), Mastery, Theoretical, Challenges, Scoreboard (`scores`), Brain Check-in (`brain-check-in`, was `/gym/check`), Expert Answer, and Solve an MCQ. Route folders moved with their sub-pages. Feature code stayed in place. Old addresses redirect permanently in `next.config.ts`. A new `test-yourself/layout.tsx` gives the apps the Test yourself sidebar and the phone touch sizes. Catalogue, links, and revalidation paths updated. The category test in `category-nav.test.ts` passes (3 of 3). It needs jiti's `alias` option for the `@/` imports, because the plain command in `webui/AGENTS.md` cannot resolve them. Per-app standard checks (sections 3.1 to 3.4) were run by six subagents, one per app group, and are not yet checked in a browser.
- 2026-12-27: moved the Organise apps under `/organise/<app>`: Notes, Weekly review (`review`), Activity log (`log`), Trip checklist, Promises, Practice log. And the Wellbeing apps under `/wellbeing/<app>`: Feeling Exercises (`feel`, with its six sub-pages), Body Basics (`body`, with Sleep and Exercise Timers), Motivation, Food Diary, Nutrition, Ingredients, Recipe Finder, and Boxing Coach (`martial-arts`). Route folders moved with their sub-pages, and feature code stayed in place. Old addresses redirect permanently in `next.config.ts`. New `organise/layout.tsx` and `wellbeing/layout.tsx` give the sidebars and phone touch sizes. Wellbeing's layout keeps the subject-switch remount that Motivation had in the Learning area, and `test-yourself/layout.tsx` has the same remount for Challenges. Kept where they are, because each has its own workspace or journey sidebar: the Tasks workspace (`/tasks`, `/tasks/daily-schedule`, `/tasks/reminders`, `/tasks/counters`, `/tasks/promise-land`) and the My Path pages (`/path/map`, `/path/coach`, `/path/recovery`). Per-app standard checks were run by five subagents, one per group. Not yet checked in a browser.
- 2026-12-27: rewrote the purpose and rules as an app standard. Agent rules moved out, with a pointer to `AGENT_DESIGN_STANDARD.md`. Removed the agent scoring line and the agent-only sections. Added the check on existing page headers before the skill badge is marked as a gap.
- 2026-12-27: moved the Think apps under `/think/<app>`: the hub (`/think`, with the drills at `/think/<drill>`), Bias, Codebreaker (with Signal Desk at `codes/signals`), Maths, Decisions, Focus session, Session (was `/gym/session`), Puzzle, Riddle, Observation Trainer, Foresight Trainer, Battleground, Simulator, and Guess Game (were under `/practice`). Route folders moved with their sub-pages. Feature code stayed in place. Old addresses redirect permanently in `next.config.ts`. A new `think/layout.tsx` gives the apps the Think sidebar and the phone touch sizes that the Mind Gym and Practice layouts gave them. Catalogue, nav, page list, links, agent tool hrefs, and `revalidatePath` calls updated. The category test passes (3 of 3), with new cases for `/think/session`, `/think/bias`, and `/think/numbers`. All Think tests pass, and `tsc` shows no errors in `src/`. Not yet checked in a browser. The browser-storage and scoring items from the per-app checks are still open.
- 2026-12-27: moved the Remember apps under `/remember/<app>`: Spaced Revision (`memory-revision`), Memory Helper, Memory Questions, Memory Quiz, and Memory Drills with the Palace (`memory`, was `/gym/memory`). Moved the Work apps under `/work/<app>`: Career (`career`, was `/career`), Interview (`interview`, was `/practice/interview`), and Project Recommender (`projects`, was `/learning/projects`). Money stays at `/money`, which already has its own folder and layout. Route folders moved with their sub-pages. Feature code stayed in place. Old addresses redirect permanently in `next.config.ts`. New `remember/layout.tsx` keeps the Learning area's subject-switch remount, and new `work/layout.tsx` gives the Work sidebar, the same remount, and the phone touch sizes. The Career layout was removed because `work/layout.tsx` provides the sidebar. Catalogue, links, query-string links, agent tool hrefs, and `revalidatePath` calls updated. Per-app standard checks were run by eight subagents, one per group. The category test passes (3 of 3). All 34 changed test files pass (one of them is a plain-script test, exit 0). `tsc` shows no errors in `src/`. Not yet checked in a browser. Open items are the scoring decisions (money XP, quiz and palace recall, interview 0–10 scores, career application XP), browser-wide or non-skill storage (Project Recommender generate session, memory drills and palace, Session practice log), and two shared-component items: the tab bar and back link sit above the titles.
- 2026-12-27: created the Create category's own path (`/create/<app>`): the Creative Exercises hub, Idea gym, Mixer, the Craft Studios hub and its tools (`/create/studio/...`), Story Sayer, Daily task, and Visual feedback. The routes moved with their sub-pages. The old Career layout was removed, because the new `create/layout.tsx` provides the sidebar, the subject-switch remount, and the phone touch sizes. Redirects are in `next.config.ts`. Per-app checks ran as seven subagents. `next typegen` was run to refresh the stale route types. Not yet checked in a browser.
- 2026-12-27: the Other category listed apps that were already in another category. Stored page rows kept their old addresses, and the folded tabs were not folded. Fixed in the catalogue code, not in the stored data: `MOVED_ADDRESSES` lists the old-to-new pairs (checked against `next.config.ts` by `catalog-stale.test.ts`), a stored row is hidden when its new address is already known, `/dashboard/*` and `/utilities` are not offered, folded-tab keys keep their old addresses, and folded tabs of the Projects app resolve to their parent. The Other category now has no apps. It stays as the fallback for pages added without a category. The stored rows still exist in `db.json` and show in the Page Manager; removing them there is a separate step.
- 2026-12-27: moved the Learn apps under `/learn/<app>`: Study plan (`roadmap`), Learning tasks (`tasks`), Adaptive tutor, Key points, Course builder, Knowledge map, How to be 1 percent, Topic of the day, Resource suggestor, Trends, arXiv, Topic suggestions, Pareto topics, Milestones, and the Margin Reader (`/reader` → `/learn/reader`). Learning's other pages stay under `/learning`. Redirects are in `next.config.ts`. A new `learn/layout.tsx` gives the Learn sidebar, the subject-switch remount, and the phone touch sizes. Per-app checks ran as eight subagents. Open items: the Study plan and Knowledge map headings sit below shared tabs and the map name; Trends history is not scoped by skill (shared `useResultHistory`); the Margin Reader's shared document list and viewer; draft fallbacks in browser-wide keys (Course builder, Adaptive tutor); the Learning tasks effect that sets state synchronously (possible lint failure); and Milestones hides its purpose line on phones. Not yet checked in a browser.
- 2026-12-28: added two catalogue categories, Personal and General. Personal (`/personal/<app>`): Feeling Exercises (`feel`, with its sub-pages), Body Basics (`body`), Motivation, Food Diary, Nutrition, Ingredients, Recipes (`recipe-finder`), Notes, Weekly Review (`review`), Activity log (`log`), Trip checklist, Promises, Budget, Money Calculators, Money First Step (`money-first-step`, the old `/money` page; `/money/practice` stays), Decisions, and Brain Check-in. General (`/general/<app>`, was Utilities): Web Search, Diagram, Vision, Charts, Markdown Viewer, Live Transcription, Text to Speech, AI Detector, and RSS (`rss`). Both have their own sidebar layouts. Old addresses redirect permanently in `next.config.ts`, and `MOVED_ADDRESSES` lists them. The By skill board and its app manager no longer offer Personal or General apps (`forSkillBoard`). Boards that already hold one still show it, and the Dashboard lists them. Starter packs no longer offer them. Kept where they were, because they have their own workspace sidebar or depend on a skill: Tasks (`/tasks`, with its reminders, counters and promise land), Path map and Coach (`/path`), Body and recovery (`/path/recovery`), and Practice log (`/organise/practice-log`). The category test, catalogue tests and `tsc` on `src/` pass. Not yet checked in a browser.
- 2026-12-30: merged the feature layout standard into this document (page types, layout rules, checks, and the width audit). Added `FeaturePage` (Stage type) and tried it on Idea Gym and Idea Mixer. Debate opens its only session. Fixed the Reminders chips and the doubled Challenge Giver message.
- 2026-12-30: renamed from `APP_DESIGN_STANDARD_FEATURES.md`. Agents stay in `AGENT_DESIGN_STANDARD.md`, which now points here for page design.
- 2026-12-30: added the workspace variant of the Run page type and recorded Debate as an adopted design (section 3.2.1). Debate got a new match header, rounds and scoreboard verdict, and a fix for the verdict scrolling the headers off screen. Its Playwright spec passed 7 of 7 twice with one worker; with parallel workers one or two cases failed, probably because they share one account (not confirmed).

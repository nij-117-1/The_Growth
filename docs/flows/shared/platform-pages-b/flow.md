# Flow: platform pages (part B)

This file lists the pages in the order the apps lister gives them, then gives one spec for each page. Each spec lists the route, the source file, whether it is a server or client component, what the page is for, the on-screen text (copied from source and checked by grep), its states, its actions, and its data.

Every quoted string below was found in its cited file with a literal search. Text that the page gets from a child component is not quoted, and the spec says so.

## Page order

1. `/skills`: the skill manager. Add, edit, switch or delete a skill. Links to the skill board on `/dashboard?view=skill`.
2. `/start`: Start here. Say the goal once. Links to `/dashboard`, or to the path map and Mind Gym after a goal is saved.
3. `/[...catchAll]`: any signed-in address with no page shows the not-found response.
4. `/example`: sample page with three summary cards and a table.
5. `/example/settings`: sample settings page with the signed-in username and e-mail, read-only.
6. `/dashboard`: Dashboard with two views, Overview (default) and By skill.
7. `/general`: General category hub.
8. `/general/rss/manager`: RSS Feed Manager.
9. `/growth`: My Growth, the next step, today's due items and last week.
10. `/gym`: Mind Gym "Today", one pick for today and four areas.
11. `/gym/progress`: My progress, 4-week trends.
12. `/gym/work`: My work, saved attempts and the check-in link.
13. `/gym/x/[id]`: one Mind Gym exercise.
14. `/learn`: Learn, choose the master subject.
15. `/learn/sessions`: My Sessions, saved trees, paths and courses.
16. `/learn/skill-architect/[id]`: one skill tree.
17. `/learn/skill-architect/new`: Create Skill Tree.
18. `/learn/tools`: Learning Tools directory.
19. `/linguistic`: Linguistic hub. First a language pair, then the tools.
20. `/path`: Today's Training, the My Path daily session.
21. `/personal`: Personal category hub.
22. `/practice`: Practice picker.
23. `/tools`: Tools hub.
24. `/tools/brain-dump`, `/tools/brain-dump/[id]`, `/tools/brain-dump/new`: three addresses with no page, all redirected (items 24 to 26, in the lister's order).
27. `/utilities`: Utilities hub.

Branches that apply to several pages:

- Page not found (any page with an id): `/gym/x/[id]` and `/learn/skill-architect/[id]` call `notFound()` when the id matches nothing.
- Read failure: most pages catch the read error, log it, and show a fallback. The fallback is listed in each page's States.
- Three addresses have no page: `/tools/brain-dump`, `/tools/brain-dump/[id]`, `/tools/brain-dump/new`. A redirect in `webui/next.config.ts` sends them to `/personal/notes` (see the specs at the end).

---

## 1. `/skills`

**Identity**
- Route: `/skills`
- Source: `webui/src/app/(authenticated)/skills/page.tsx`
- Route group: `(authenticated)`, removed from the address.
- Server component. It calls `validateIdentity()` and `getMasterSubjectsForUser`.

**Purpose:** One place to add, edit, switch and delete the skills (master subjects) a person studies.

**Layout regions**
1. Page title bar, set by `SetPageTitle`.
2. The `SkillsPage` component (from `features/skills-page/components/skills-page.tsx`), which holds the list, the add button, and the dialogs.

**On-screen text** (page level)
- Title, set through `SetPageTitle`: `Skills` (source `skills/page.tsx`, `SetPageTitle title="Skills"`).
- Child component strings (from `features/skills-page/components/skills-page.tsx`), also grep-checked:
  - Empty state: `No skills yet`, and the example card reads `Example`, `Spanish`, `Knowledge · Goal: hold a five-minute conversation`.
  - Active skill: `Goal: ` then the goal text, and the link `Open its board` (to `/dashboard?view=skill`).
  - Helper text: `Pick one below. Your tools and AI work on the skill in use.`
  - Other skills: list labelled `Other skills`, and `Add another skill to switch between them.`
  - Icon buttons have the labels `Edit <name>` (from the skill name) and `Delete`.

**States**
- Loaded: the list, with the skill in use at the top.
- Empty: the `No skills yet` state, with the example card.
- Read failure: the page uses `{ subjects: [], activeId: null }` as its fallback, so the empty state shows. No error message is shown. Open question: whether the person can tell a failed read from a real empty list.
- Limit: the add button is disabled when `list.atLimit` is true (from `skills-page.tsx`).

**Actions**
- Add a skill (button, opens the create dialog). Saves a new master subject.
- Switch to another skill (button `switchTo`). Makes it the active skill.
- Edit (icon button). Opens the edit dialog.
- Delete (icon button). Opens a removal dialog with two buttons, a cancel button and a destructive button. The removal step is in `skills-page.tsx`; whether it can be undone was not checked.
- `Open its board`: a link to the skill board.

**Data on this page:** see `data.md`, section "Master subjects".

---

## 2. `/start`

**Identity**
- Route: `/start`
- Source: `webui/src/app/(authenticated)/start/page.tsx`
- Server component. Uses `validateIdentity()`, `readSharedGoal` and `GoalSetup`.

**Purpose:** Set the one goal that My Path, the AI tools and Mind Gym all use.

**Layout regions**
1. Page title (`SetPageTitle` with an empty title), then the `<h1>`.
2. Short intro paragraph.
3. Error notice, shown only when the goal could not be read.
4. The `GoalSetup` form (from `features/goal/components/GoalSetup.tsx`).
5. One ghost button at the bottom.

**On-screen text**
- Heading: `Start here`.
- Intro: `Say your goal once. My Path, your AI tools and Mind Gym use it. It takes about two minutes to get going.`
- Error notice (shown when `readSharedGoal` fails): `Your saved goal could not be loaded. Nothing was changed.`
- Bottom button: `Go to the dashboard` when a goal exists, `Skip for now` when none does.
- Success message in `GoalSetup` (seen in source, shown after a save): `Your goal is saved. Pick your next step.`, with links `Add the stages of your path` (to `/path/map`) and `Do a short Mind Gym exercise` (to `/gym`).

**States**
- No goal yet: the form is empty, and the bottom button says `Skip for now`.
- Goal saved: the form shows the current goal, and the bottom button says `Go to the dashboard`.
- Read failure: the error notice shows and the form is empty. The source says "Nothing was changed." Whether saving from the form is allowed in this state was not checked.
- Success: the `GoalSetup` success message with the two next-step links.

**Actions**
- Save the goal (inside `GoalSetup`). Writes the shared goal.
- `Go to the dashboard` or `Skip for now`: link to `/dashboard`.

**Data on this page:** see `data.md`, section "Shared goal".

---

## 3. `/[...catchAll]`

**Identity**
- Route: any signed-in address that no other page matches.
- Source: `webui/src/app/(authenticated)/[...catchAll]/page.tsx`
- Server component. Calls `notFound()` and renders nothing else.

**Purpose:** Make unknown signed-in addresses show the not-found response, not a blank page.

**Layout regions:** none of its own. The not-found response is shown.

**On-screen text:** none in this file. The text comes from the app's not-found response, which was not read (open question).

**States**
- Any unmatched address: not-found response.

**Actions:** none.

**Data on this page:** none.

---

## 4. `/example`

**Identity**
- Route: `/example`
- Source: `webui/src/app/(authenticated)/example/page.tsx`
- Server component. No data read. Sample content only.

**Purpose:** A starter page that shows the shared building blocks (header, summary cards, table). It is not a real feature.

**Layout regions**
1. Page header (`PageHeader`): icon, title, description.
2. Three summary cards in a row from `sm` up.
3. One card with a table.

**On-screen text** (all grep-checked in `example/page.tsx`)
- Header title: `Example App`.
- Header description: `A reference page built from the starter's shared components.`
- Card labels: `Total items` (value `128`), `Active` (value `96`), `Completed` (value `32`).
- Table card title: `Recent jobs`. Description: `Sample data. Replace it with your own API calls.`
- Column headers: `Name`, `Owner`, `Status`.
- Status badges: `Running`, `Completed`, `Queued`.
- The three table rows are fixed sample values in the source. They are not real records.

**States**
- Only one state. The sample data is always shown.

**Actions:** none.

**Data on this page:** none. Everything is a fixed value in the file.

---

## 5. `/example/settings`

**Identity**
- Route: `/example/settings`
- Source: `webui/src/app/(authenticated)/example/settings/page.tsx`
- Server component. Calls `validateIdentity()`.

**Purpose:** A sample settings page that shows the signed-in person's username and e-mail, read-only, to show how a page reads the signed-in person.

**Layout regions**
1. Page header: icon, title and description.
2. One card with two read-only fields.

**On-screen text** (grep-checked in `example/settings/page.tsx`)
- Header title: `Settings`. Description: `Account details for the signed-in user.`
- Card title: `Account`. Description: `Read from the auth guard on the server.`
- Field labels: `Username` and `Email`. Each shows the value read from the sign-in record. The values are not written in this doc.

**States**
- Only one state. Both fields are always filled from the sign-in record.

**Actions:** none. Fields are read-only.

**Data on this page:** the sign-in record's username and e-mail, read by `validateIdentity()`. No stored record.

---

## 6. `/dashboard`

**Identity**
- Route: `/dashboard`. The lister calls this "Today".
- Source: `webui/src/app/(authenticated)/dashboard/page.tsx`
- Server component. Reads `searchParams` and the view cookie.

**Purpose:** The home screen. Overview shows today's work, skills and apps. By skill shows one board per skill.

**Layout regions**
1. View switch (`ViewToggle`), right-aligned, with the accessible name `Dashboard view`.
2. The chosen dashboard: `OverviewDashboard`, or `SkillDashboard` when By skill is chosen.

**On-screen text**
- The page itself shows no text. The metadata title `Dashboard` is the browser-tab title (not in the page body). The text of `ViewToggle`, `OverviewDashboard` and `SkillDashboard` was not read.

**States**
- Overview (default): chosen when no view is given and the cookie is not `skill`.
- By skill: chosen when the query `view=skill` or the cookie says so. The choice is read on the server so the page does not flicker.
- Admin denied: when the query `denied` equals `admin`, the flag is passed to the dashboard as `denied`. How the child shows it was not read.

**Actions**
- View switch (`ViewToggle`): sets the view and saves it in the cookie. Not reversed by this page.

**Data on this page:** the view cookie (named by `DASHBOARD_VIEW_COOKIE` in `features/dashboard/lib/view.ts`). See `data.md`.

---

## 7. `/general`

**Identity**
- Route: `/general`
- Source: `webui/src/app/(authenticated)/general/page.tsx`
- Server component. Calls `validateIdentity()` and `loadCatalogue`.

**Purpose:** The General category's menu, with the General apps listed under it.

**Layout regions:** the shared `CategoryHub` component. Its layout is in `features/menu-hubs/components/CategoryHub.tsx`.

**On-screen text** (from `features/menu-hubs/components/CategoryHub.tsx`, grep-checked)
- Search placeholder: `Search by name or need`.
- Empty group message: `No apps here yet.`
- The page title is set to an empty string; the category name comes from the hub.

**States**
- Loaded: the list of General apps.
- Empty category: `No apps here yet.`

**Actions**
- Search (filters the apps by name or need).
- App links (open each app, for example `/general/web-search`).

**Data on this page:** the catalogue for the signed-in person (`loadCatalogue`), read only.

---

## 8. `/general/rss/manager`

**Identity**
- Route: `/general/rss/manager`
- Source: `webui/src/app/(authenticated)/general/rss/manager/page.tsx`
- Server component. Renders a client component, `RssManagerPage`.

**Purpose:** Set up the RSS and Atom feed providers that the RSS viewer reads from.

**Layout regions**
1. Page title through `SetPageTitle`.
2. The `RssManagerPage` component (in `features/utilities/rss/components/manager/`).

**On-screen text**
- Title: `RSS Manager` (grep-checked, `SetPageTitle title="RSS Manager"`).
- The metadata title `RSS Feed Manager | Tools` is the browser tab title, not in the body.
- Component text was not read (open question).

**States:** not read. The component is the only content.

**Actions:** managed inside `RssManagerPage` (not read).

**Data on this page:** feed settings and read-state. Namespaces are `rss-feeds` and `rss-read` (`features/utilities/rss/lib/store.ts`, `read-store.ts`). Field names were not read.

---

## 9. `/growth`

**Identity**
- Route: `/growth`
- Source: `webui/src/app/(authenticated)/growth/page.tsx`
- Server component. Reads several areas in parallel.

**Purpose:** Show the next step, what is due today, and how the last week went.

**Layout regions**
1. Page title through `SetPageTitle` (empty title).
2. `GrowthOverview`, with the data, the suggested steps and the week strip.

**On-screen text**
- The page has no on-screen text of its own. The metadata title `My Growth` is the browser-tab title.
- Text from `GrowthOverview` was not read (open question).

**States**
- Each area is read separately. A missing area is passed as `null` or a count of zero. The source comment says: "Unknown is not zero: do not suggest adding a goal when goals could not be read." So an unreadable goals area does not produce the "add a goal" step.
- Inputs given to `suggestSteps` (the rules inside it were not read): overdue tasks, due reviews (memory and questions), habits left today, overdue goals, open goals, practice minutes in the last 7 days, the next milestone title, and whether the weekly review is due.

**Actions:** not read (inside `GrowthOverview`).

**Data on this page:** see `data.md`, section "Growth reads".

---

## 10. `/gym`

**Identity**
- Route: `/gym`. The page heading is `Today`.
- Source: `webui/src/app/(authenticated)/gym/page.tsx`
- Server component. Sits under `gym/layout.tsx`, which adds touch-size rules.

**Purpose:** One short Mind Gym session for today, chosen for the person, and the four Mind Gym areas.

**Layout regions**
1. Header: `<h1>` and one line of text.
2. Left column: the `TodayPick` card, the practice line and week strip, and the links to progress and work.
3. Right column: the `GoalFinder` form (or an error notice).
4. Full-width row: the daily brain session card.
5. Full-width grid: the four areas (from `GYM_APPS`).

**On-screen text** (grep-checked in `gym/page.tsx`)
- Heading: `Today`.
- Intro: `One short session to train your mind.`
- Practice line, when no practice exists: `New here? Just press Start. You cannot get it wrong.`
- Practice line, when practice exists: `You practised on N day(s) this week.` The source is `You practised on ${days} ${days === 1 ? "day" : "days"} this week.`
- Links: `My progress` (to `/gym/progress`), and `See my work` (to `/gym/work`, shown only when there is at least one attempt).
- Error notices: `Your saved work could not be loaded, so this pick ignores it.` (attempts failed) and `Your goals could not be loaded. Reload to try again.` (profile failed).
- Daily session card: heading `Daily brain session`, text `Review, memory and thinking. About 15 minutes, when you have the time.`, button `Open session` (to `/think/session`).
- Area grid heading: `Or choose an area`. Each area card shows the area's title and tagline from `APP_INFO`.

**States**
- New person: the pick is shown, with the line `New here? Just press Start. You cannot get it wrong.`
- Returning person: the count line with `You practised on N days this week.` and the week strip.
- Attempts failed: the alert notice replaces the count line and the week strip.
- Profile failed: the goal form is replaced by the alert notice. Today's pick is still shown.
- Today already done: the component gets `doneToday`. How it shows that was not read.

**Actions**
- The `TodayPick` card (start today's pick). Opens the chosen exercise (`/gym/x/<id>`, or a tool or think route). Not read.
- `My progress` and `See my work`: links.
- `Open session`: link to `/think/session`.
- Area links: each goes to its area page (`APP_INFO[app].href`).
- The goal form (`GoalFinder`): saves goals, minutes and field. Not read in detail.

**Data on this page:** see `data.md`, sections "Mind Gym profile", "Mind Gym attempts", "Mind Gym practice log".

---

## 11. `/gym/progress`

**Identity**
- Route: `/gym/progress`
- Source: `webui/src/app/(authenticated)/gym/progress/page.tsx`
- Server component. Uses `ConfirmButton` (client) and `clearResultsAction` (server action).

**Purpose:** Show how the practice counts have changed over the last 4 weeks, compared with the 4 weeks before.

**Layout regions**
1. Header: `<h1>` and a paragraph.
2. Either the empty state or a list of trend cards in two columns from `lg`.
3. Footer row: a link back to Mind Gym and the delete button (only when there are trends).

**On-screen text** (grep-checked in `gym/progress/page.tsx`)
- Heading: `My progress`.
- Intro: `The last 4 weeks beside the 4 before. These are practice counts, not a score of you. Harder levels can lower the share right.`
- Empty state title: `Nothing to compare yet`. Text: `Finish one drill, for example the Daily Mix: 6 of 8 right. It then shows here as a bar, with its date, and it is compared with the 4 weeks before.` Button: `Open the Daily Mix` (to `/think/daily`).
- Each trend card: the activity name, and the area name. Area names are `Thinking drills`, `Maths`, `Memory`, `Ideas`, `Focus`.
- Period rows: `Last 4 weeks` and `4 weeks before`. When a period has no sessions, the text is `no sessions`.
- Expandable `Latest sessions`. Each row is a date and the result: `N of M right` for most areas, `N ideas` (with `, M kinds` when given) for Ideas, and `N minutes, M distractions` for Focus.
- Footer: `Do today’s exercise` (to `/gym`).
- Delete button: label `Delete progress history`. After the first tap the label becomes `Tap again to delete all progress history`.

**States**
- Empty: `Nothing to compare yet` and the Daily Mix button.
- Loaded: the trend list, the footer.
- Read failure: not handled on this page. The error is not caught in the page code, so the app's error boundary would show (open question).

**Actions**
- `Delete progress history`: the first tap changes the label to the confirm text, and the second tap runs `clearResultsAction`. The server function `clearResults` sets the saved results to an empty list, so all progress history is removed. Undo was not checked.
- `Open the Daily Mix`, `Do today’s exercise`: links.
- `Latest sessions`: expands the list (a `details` element).

**Data on this page:** see `data.md`, section "Mind Gym results".

---

## 12. `/gym/work`

**Identity**
- Route: `/gym/work`
- Source: `webui/src/app/(authenticated)/gym/work/page.tsx`
- Server component. Renders `Portfolio` with the saved attempts.

**Purpose:** Show everything saved from Mind Gym, and how it has changed.

**Layout regions**
1. Header: `<h1>`, one line, a line about check-ins with a link.
2. The `Portfolio` component (not read) or the alert notice.

**On-screen text** (grep-checked in `gym/work/page.tsx`)
- Heading: `My work`.
- Intro: `Everything you saved, and how it has changed.`
- Check-in line: `Emotion check-ins are kept separately.` and the link `See your check-ins` (to `/personal/feel/check-in`).
- Error notice (attempts failed): `Your saved work could not be loaded. It has not been deleted. Reload to try again.`
- Fallback title for an exercise no longer in the catalogue: `Older exercise`.

**States**
- Loaded: the `Portfolio` component with the items and the practice days.
- Read failure: the error notice. The page says the data was not deleted.
- The practice log can fail on its own. In that case the days list is empty and the page still loads (logged with `console.error`).

**Actions:** inside `Portfolio` (not read). The link to check-ins.

**Data on this page:** see `data.md`, sections "Mind Gym attempts" and "Mind Gym practice log".

---

## 13. `/gym/x/[id]`

**Identity**
- Route: `/gym/x/<exercise id>`
- Source: `webui/src/app/(authenticated)/gym/x/[id]/page.tsx`
- Server component. Renders `ExerciseRunner` (client, from `features/gym/components/ExerciseRunner.tsx`).

**Purpose:** Run one Mind Gym exercise from the catalogue.

**Layout regions:** the `ExerciseRunner` component. The page sets the title only.

**On-screen text**
- The page sets the browser title to `<exercise title> | Mind Gym`, or `Mind Gym` if the exercise is missing. The exercise text itself comes from `ExerciseRunner` (not read).

**States**
- Known exercise id: the runner.
- Unknown id: `notFound()` (the not-found response).

**Actions:** inside `ExerciseRunner` (not read).

**Data on this page:** the exercise catalogue entry (from `features/gym/catalog.ts`) and the attempts the runner saves. See `data.md`.

---

## 14. `/learn`

**Identity**
- Route: `/learn`
- Source: `webui/src/app/(authenticated)/learn/page.tsx`
- Server component. Calls `validateIdentity()` and `getMasterSubjectsForUser`. Renders client children `RecentLearning` and `MasterSubjectPicker`.

**Purpose:** Choose the master subject being studied. The AI uses it as background in every learning tool.

**Layout regions**
1. `<h1>` and intro.
2. Start card (three states described below), with a row of buttons at the bottom.
3. `RecentLearning` (recent pages, client component, not read).
4. `MasterSubjectPicker` in a block with the id `subjects`.

**On-screen text** (grep-checked in `learn/page.tsx`)
- Heading: `Learn`.
- Intro: `Pick the subject you are studying. The AI uses it as background in every learning tool, and your saved roadmaps, tasks, and topics follow it.`
- Start card with an active subject:
  - Label: `Studying now`. Heading: the subject's name.
  - Text: `Saved plans, tasks, and topics for this subject are kept under it. Switch below at any time.`
- Start card with no subject:
  - Heading: `Start with a subject`.
  - Three steps: `Add the subject you are studying.`, `Pick a tool for what you want to do now.`, `Your plans, tasks, and topics stay under that subject.`
  - Button: `Choose a subject` (jumps to `#subjects`).
- Button row, labelled `Next step`: `Find a learning tool` (to `/learn/tools`) and `Continue a saved session` (to `/learn/sessions`).

**States**
- No subject: the three steps. The `Choose a subject` button is the only button in that card.
- Active subject: the subject name. `Find a learning tool` is the primary button.

**Actions**
- Choose or switch a subject (`MasterSubjectPicker`, not read in detail).
- `Find a learning tool`, `Continue a saved session`, `Choose a subject`.

**Data on this page:** the master subject file. See `data.md`, section "Master subjects".

---

## 15. `/learn/sessions`

**Identity**
- Route: `/learn/sessions`
- Source: `webui/src/app/(authenticated)/learn/sessions/page.tsx`
- Server component. Calls `collectHubItems()` and renders `SessionsHub`.

**Purpose:** Gather the saved skill trees, How to Be 1% paths and courses in one place.

**Layout regions**
1. Page title through `SetPageTitle`: `My Sessions`.
2. `SessionsHub` with the collected items (component not read).

**On-screen text**
- Title: `My Sessions` (grep-checked).
- Text from `SessionsHub` and the item counts in `features/learning/sessions-hub/lib/count-label.ts` was not read.

**States**
- Loaded: `SessionsHub` with the items.
- Read failure: the page passes `failed` to `SessionsHub`. How it is shown was not read.

**Actions:** inside `SessionsHub` (not read). Each saved item opens its own page.

**Data on this page:** the items are collected from other features (see `collect.ts`). Field names not read.

---

## 16. `/learn/skill-architect/[id]`

**Identity**
- Route: `/learn/skill-architect/<tree id>`
- Source: `webui/src/app/(authenticated)/learn/skill-architect/[id]/page.tsx`
- Server component. Calls `getTreeAction(id)` and renders `SkillTreeDetailPage` (client).

**Purpose:** Show one saved skill tree with its progress and guide.

**Layout regions**
1. Title through `SetPageTitle`, set to the tree's topic.
2. `SkillTreeDetailPage` (progress and guide columns side by side on desktop, per the source comment).

**On-screen text**
- The page title is the tree's topic (dynamic). The browser title is `<topic> | Skill Architect`, or `Skill Architect` if the tree is missing. The rest of the text is in `SkillTreeDetailPage` (not read).

**States**
- Tree found: the detail page.
- Tree not found: `notFound()`.

**Actions:** inside `SkillTreeDetailPage` (not read).

**Data on this page:** one skill tree, read by `getTreeAction`. Field names not read (open question).

---

## 17. `/learn/skill-architect/new`

**Identity**
- Route: `/learn/skill-architect/new`
- Source: `webui/src/app/(authenticated)/learn/skill-architect/new/page.tsx`
- Server component. Renders `SkillTreeCreatePage`.

**Purpose:** Generate a new root-skill progression tree for any topic.

**Layout regions:** title through `SetPageTitle`, then `SkillTreeCreatePage` (not read).

**On-screen text**
- Title: `Create Skill Tree` (grep-checked, `SetPageTitle title="Create Skill Tree"`).
- Browser title: `Create Skill Tree | Learning`. Description: `Generate a new root-skill progression tree for any topic.` (metadata, not in the body).
- Form text: not read.

**States:** not read.

**Actions:** inside `SkillTreeCreatePage`. The metadata says it generates a tree for any topic. Whether a model is called was not checked.

**Data on this page:** writes a new skill tree on save. Field names not read.

---

## 18. `/learn/tools`

**Identity**
- Route: `/learn/tools`
- Source: `webui/src/app/(authenticated)/learn/tools/page.tsx`
- Server component. Calls `validateIdentity()` and `getMasterSubjectsForUser`. Renders client `ToolsSearchDirectory`.

**Purpose:** One directory of every Learn tool, grouped by what the person wants to do.

**Layout regions**
1. Header: `<h1>`, intro, and a line about the active subject with a link.
2. `ToolsSearchDirectory` (search and list, not read).

**On-screen text** (grep-checked in `learn/tools/page.tsx`)
- Heading: `Learning Tools`.
- Intro: `Find the right tool for what you want to do right now.`
- Subject line with an active subject: `The tools use <subject name> as background.`
- Subject line with none: `No master subject yet. The tools still work, but they fit better once you add what you study.`
- Link: `Change subject` (active) or `Choose a subject` (none). Both go to `/learn#subjects`.

**States**
- Active subject: the background sentence, and `Change subject`.
- No subject: the sentence without a subject name, and `Choose a subject`.

**Actions**
- The subject link. Search and the tool cards are inside `ToolsSearchDirectory` (not read).

**Data on this page:** the master subject file (read only). See `data.md`.

---

## 19. `/linguistic`

**Identity**
- Route: `/linguistic`
- Source: `webui/src/app/(authenticated)/linguistic/page.tsx`
- Server component with two paths. It calls the language profile store, and the words store when a pair is chosen.

**Purpose:** Learn a language by using it. First pick the language pair. After that, show today's round, the pair and the tools.

**Layout regions, when no pair is chosen**
1. Title, heading and intro.
2. `PairSetup` (the pair form, not read).

**Layout regions, when a pair is chosen**
1. Heading `Get better at <language>` with the language in a `<bdi>` element.
2. `HubNextSteps` (today's round and progress, not read).
3. `Your language pair` section: `ActiveLanguageNotice`, `LearningSettings`, `AddPairButton`.
4. `All tools` section: `PhoneToolList` (compact rows) and, on `md` and up only, a closed disclosure with the full `ToolsDirectory`.

**On-screen text** (grep-checked in `linguistic/page.tsx`)
- Before a pair: heading `Learn a language by using it`. Intro: `Pick up new words, practise them in conversation, and check what you remember. First, tell us two things. You can change them any time.`
- After a pair: heading `Get better at` followed by the language name. Intro: `Learn a little, use it, then check yourself. A short round each day is enough.`
- Section headings: `Your language pair`, `All tools`.
- Disclosure: `Browse all N tools`, where N is the number of tools in the sections (the count is computed). It shows `Show` when closed and `Hide` when open.

**States**
- No pair chosen: the pair form only. The tools list is not shown on this page (the sidebar still lists them, per the source comment).
- Pair chosen: `HubNextSteps` gets progress computed from the saved words by `hubProgress` (its rendering was not read).
- Words could not be loaded: the words are replaced by an empty list and the page still loads. The error is logged with `console.error` (`[linguistic] Could not load saved words:`).

**Actions**
- The pair form (`PairSetup`) and `AddPairButton`.
- The tool links (`PhoneToolList`, `ToolsDirectory`). Each goes to its tool.
- The disclosure (`Show` / `Hide`).

**Data on this page:** see `data.md`, sections "Language profiles" and "Language words".

---

## 20. `/path`

**Identity**
- Route: `/path`. The page heading is `Today's Training`.
- Source: `webui/src/app/(authenticated)/path/page.tsx`
- Server component. Reads paths, finished sessions and body logs. Renders client `TodaySession`. Also renders `DeviceDaySync` with today's date (its code was not read).

**Purpose:** One clear session for today on the person's path to their goal, with the week's record and links to related pages.

**Layout regions (normal state)**
1. `DeviceDaySync` (no visible output) and the title block with the goal line.
2. Left column: `TodaySession`, the session for today.
3. Right column: a card `Where you are`, a card `This week` (when saved sessions load), and a card `Also today`.

**On-screen text** (grep-checked in `path/page.tsx`)
- Heading: `Today's Training`.
- Goal line: `Your goal: <goal text>`.
- Errors: `Your path could not be loaded. Nothing was lost or changed.` with the button `Try again` (to `/path`).
- Partial error: `Your finished sessions could not be loaded. ` (when finished sessions fail) and `Your body check could not be loaded, so today's session ignores it.` (when body logs fail).
- No path, intro: `From where you are now to the top of your field, one day at a time.`
- No path card: heading `Start with your goal`. Text: `Say it in one line, for example “<example goal>”. Setting it takes about two minutes.` The example comes from the `PACKS` constant for the medicine field. Steps: `Set your goal and how many minutes a day you can give it.`, `Add the stages between here and there on your path map.`, `Come back here for one clear session each day.` Button: `Set my goal` (to `/start`).
- Normal intro: `One clear session for today.`
- `Where you are` card: heading, the stage title, `N of M checkpoints ticked`, and `No stages yet.` when there are none. When the path is an AI draft, the text `These stages are an AI draft. Please check them.` appears. Link: `See the whole path` (to `/path/map`).
- `This week` card: `No sessions marked yet this week.` or `Trained on N day(s).` The seven day letters and names are shown, with `, today` and `trained` or `no session` read to screen readers.
- `Also today` card: `Practise a real situation` (to `/communicate/real-situations`), `Say how you feel today` (to `/path/recovery` when no body check exists today) or `Body and recovery` (when one exists), and `Add a score` (to `/test-yourself/scores`).

**States**
- Read failure of the paths: `Your path could not be loaded. Nothing was lost or changed.` with `Try again`.
- No active path: the start card with `Set my goal`.
- Active path, no stages: `No stages yet.`
- Active path, partial failure: the partial alert, and the rest of the page is shown.
- Active path, AI draft: the draft note.
- Today done: `doneToday` is passed to `TodaySession`. How it shows was not read.

**Actions**
- `Set my goal` (start card) → `/start`.
- `Try again` (error card) → `/path`.
- `See the whole path` → `/path/map`.
- The three `Also today` links.
- `TodaySession` (record today's session, not read).

**Data on this page:** see `data.md`, sections "Path document", "Finished sessions", "Body and recovery log".

---

## 21. `/personal`

**Identity**
- Route: `/personal`
- Source: `webui/src/app/(authenticated)/personal/page.tsx`
- Server component. Same pattern as `/general`.

**Purpose:** The Personal category's menu, with its apps listed under it.

**Layout regions:** the shared `CategoryHub` (see `/general`).

**On-screen text:** the page's own metadata title is `Personal`, and its description reads `Personal apps for yourself: feelings, body, food, notes, money and more.` That is metadata, not body text. The body text comes from `CategoryHub` (`Search by name or need`, `No apps here yet.`).

**States:** loaded list, or `No apps here yet.` when the category is empty.

**Actions:** search and app links (see `/general`).

**Data on this page:** the catalogue for the signed-in person, read only.

---

## 22. `/practice`

**Identity**
- Route: `/practice`
- Source: `webui/src/app/(authenticated)/practice/page.tsx`
- Server component, no data read here. Renders client `PracticePicker`.

**Purpose:** Choose what to practise. Practice is for rehearsal before a real situation, with AI feedback.

**Layout regions**
1. Page title through `SetPageTitle`.
2. `PageHeader` with the icon, title and description.
3. `PracticePicker` (search and choices, not read).

**On-screen text** (grep-checked in `practice/page.tsx`)
- Title: `Practice`.
- Description: `Rehearse before it counts. Search for what you want to get better at, then get AI feedback on your attempt.`
- Picker text: not read.

**States:** not read.

**Actions:** the picker (not read).

**Data on this page:** none in this file.

---

## 23. `/tools`

**Identity**
- Route: `/tools`
- Source: `webui/src/app/(authenticated)/tools/page.tsx`
- Server component. No data read. Renders `MenuHub` with groups from the tools section list.

**Purpose:** Helpers for notes, food, recipes, budgets and everyday tasks.

**Layout regions**
1. Page title through `SetPageTitle`.
2. `PageHeader` with an action link.
3. `MenuHub` with search and groups.

**On-screen text** (grep-checked in `tools/page.tsx`)
- Title: `Tools`.
- Description: `N tools in M groups: food, recipes, and everyday life. Search, diagrams, and speech are in Utilities.` (N and M are counted in the page.)
- Header action link: `New here? Start with Notes` (to `/personal/notes`).
- `MenuHub` search label `Search tools`, placeholder `Search by name or need`, example `food`.
- Metadata description (not in the body): `Helpers for notes, food, recipes, budgets, and everyday tasks. Search, diagrams, files, and speech are under Utilities.`

**States:** the full group list, and search results when a search is entered (from `MenuHub`).

**Actions:** search, group toggles, tool links (from `MenuHub`).

**Data on this page:** none stored. The tool list is built from `toolsSections` in code.

---

## 27. `/utilities`

**Identity**
- Route: `/utilities`
- Source: `webui/src/app/(authenticated)/utilities/page.tsx`
- Server component. No data read. Renders `MenuHub` with groups from the utilities section list.

**Purpose:** Helpers for search, diagrams, charts, files, speech, feeds and AI-text checks.

**Layout regions**
1. Page title through `SetPageTitle`.
2. `PageHeader`.
3. `MenuHub` with search and groups.

**On-screen text** (grep-checked in `utilities/page.tsx`)
- Title: `Utilities`.
- Description: `N utilities in M groups: visuals, content, speech, search, and reading. Search by name or pick a group.` (N and M are counted in the page.)
- `MenuHub` search label `Search utilities`, placeholder `Search by name or need`, example `chart`.
- Metadata description (not in the body): `Helpers for search, diagrams, charts, files, speech, feeds, and AI-text checks.`

**States:** the full group list, and search results when a search is entered.

**Actions:** search, group choice (the `MenuHub` control labelled `Show a group`), and tool links.

**Data on this page:** none stored.

---

## 24 to 26. `/tools/brain-dump`, `/tools/brain-dump/[id]`, `/tools/brain-dump/new`

**Identity**
- Routes listed in the lister, with no `page.tsx` in `webui/src/app/(authenticated)/tools/`.
- Redirect: `webui/next.config.ts` has the rule `/tools/brain-dump/:path*` → `/personal/notes`, with `permanent: false`. The comment in the file says: "Brain Dump was merged into Notes."

**Purpose:** None on this address. The notes work is in Notes (`/personal/notes`).

**On-screen text:** none. The address redirects before any page is shown.

**States:** every address in this group redirects to `/personal/notes`. The `[id]` part is dropped (the rule has no capture into the destination). Open question: a note id on an old link is not carried over.

**Actions:** none.

**Data on this page:** none. The notes data is the notes store (see the Notes doc, not in this folder).

---

## Open questions for this file

- Child components were not read line by line. Their on-screen text, and the actions inside them, are marked "not read" above. The components are `SkillsPage`, `GoalSetup` (partly read), `CategoryHub` (partly read), `RssManagerPage`, `GrowthOverview`, `TodayPick`, `GoalFinder`, `WeekStrip`, `Portfolio`, `ExerciseRunner`, `MasterSubjectPicker`, `RecentLearning`, `SessionsHub`, `SkillTreeDetailPage`, `SkillTreeCreatePage`, `ToolsSearchDirectory`, `PairSetup`, `HubNextSteps`, `PhoneToolList`, `ToolsDirectory`, `TodaySession`, `PracticePicker`, `MenuHub`, `ViewToggle` (partly read), `OverviewDashboard`, `SkillDashboard`.
- The not-found response text was not read.
- `/gym/progress` has no error catch in its own file. Whether the app's error boundary is shown on a failed read was not run.
- Layout at phone widths was not run. Phone notes come from class names in the source only.

# Core: Today, Skills, Progress, My Path, Settings and navigation

- **Area:** the home pages that tie the system together. Routes: `/dashboard`, `/dashboard/skill-preview`, `/growth`, `/path`, `/path/coach`, `/path/coach/view`, `/path/known`, `/path/map`, `/path/map/new`, `/path/recovery`, `/settings`, `/settings/account`, `/settings/ai`, `/settings/quest`, `/skills`, `/start`. New pages: skill record, subskills, profile. Also the main menu.
- **Common changes:**
  - Most pages here are not training apps. They get no Finish panel, skill switch or Practice/Test switch.
  - They show numbers read from the activity log and the time log. They store no XP, level or rank.
  - A failed read says so. It never shows zero. The pages already do this, so keep it.
  - No merge is approved. Every Decision cell in `../MERGE_DECISIONS.md` is empty today.
  - Links that point to a moved address are updated by S12, with a redirect in `webui/next.config.ts`.

## /dashboard — Today (Overview view)

- Today: greeting, quote, goal, next step, today's list, assistant, level, feelings, body, tasks, promises, skills, apps and "More places".
- Code: `app/(authenticated)/dashboard/page.tsx`, `features/dashboard/components/OverviewDashboard.tsx`, `features/today/`, `features/activity-log/components/StatusWindow.tsx`.
- Loop: none. It is the start of the loop.
- XP: none. Opening a page gives nothing.
- Skill: skill switch no. Practice/Test no.
- Merge: G01, home, only if approved. It does not change this address.
- Change:
  - [ ] First screen: status window with skill, rank, level and time today; three quests; one main button (`OverviewDashboard.tsx`, `StatusWindow.tsx`).
  - [ ] `StatusWindow` shows area levels, not only raw XP. The rank is the active skill's rank. There is no overall rank.
  - [ ] Replace the "Daily quests" or "Today's list" rows in `TodayPanel.tsx` with the three real quests: Duty, Growth, Proof. Each names app, topic, amount and one line why.
  - [ ] Quests complete from the log, never by a click. Add "Swap" for one quest a day.
  - [ ] Show the main quest: the current My Path stage and its checkpoints, linking to `/path/map`.
  - [ ] Keep "Stressed now" one tap away (`HowNow`).
  - [ ] Move quote, assistant, tasks, promises, skills, apps and "More places" lower, or close them by default. Drop no section without saying so.
  - [ ] Add a "General practice" section whose links carry no `?skill=` (S04C).
  - [ ] After 7 or more days away: one light quest and "where you stopped". No count of missed days.
  - [ ] One failed data source gives fewer quests, not an error page.
  - [ ] Classic keeps a plain list with no game words.
- Design: status window, quest cards and rank badge from DESIGN.md. Phone: one column, status then first quest, no scrolling needed to see both. Desktop: status and quests first, side column after; both visible at 1366 by 768.
- Step: S04C, S06, S09, S13.
- Done when: the owner sees status and first quest without scrolling on a phone and at 1366 by 768. Reloading does not change the quests. The coach names the same three.

## /dashboard?view=skill — Today (By skill view)

- Today: one board per skill with goal, chosen apps and agents, coach, tasks and notes.
- Code: `features/skill-workspace/components/SkillDashboard.tsx`, `SkillBoard.tsx`, `features/dashboard/components/ViewToggle.tsx`.
- Loop: Plan.
- XP: none.
- Skill: it is already about one skill. No switch. Practice/Test no.
- Merge: none.
- Change:
  - [ ] App links from the board add `?skill=<id>` (S04C).
  - [ ] Daily quests for the skill use only these active apps, plus its tasks and due reviews (`lib/store.ts`, `readWorkspaces`). Switching an app off removes it from new quests and keeps its history.
  - [ ] With no apps, quests use the suggested starter pack and the screen says so.
  - [ ] Starter packs each hold at least one Practise and one Prove app (`lib/starter-packs.ts`).
  - [ ] At most one offer a week to add or remove one app. The person decides.
  - [ ] Link to the skill record for this skill.
- Design: keep the board layout. Add the rank badge beside the skill name. Phone and desktop as now.
- Step: S04C, S06A, S08.
- Done when: an app switched off never appears in a new plan. Links from the board open apps in Skill mode.

## /dashboard/skill-preview — Old preview address: no change (redirects to `/dashboard?view=skill`)

## /growth — My Growth (becomes Progress)

- Today: one next step, a seven-day strip, today's rows, last 7 days, totals, and links to My Path and Mind Gym.
- Code: `app/(authenticated)/growth/page.tsx`, `features/growth/components/GrowthOverview.tsx`, `features/growth/lib/data.ts`.
- Loop: Review.
- XP: none. It only reads.
- Skill: no switch. It shows time and numbers per skill. Practice/Test no.
- Merge: G03, home, only if approved.
- Change:
  - [ ] Rename to "Progress" in the header and metadata.
  - [ ] Add tabs with `ToolTabsHub`: Overview and Time. The Time tab shows today, this week, per skill, per app and total hours per skill, from `features/time/`.
  - [ ] Only if G03 is approved: add Log and Weekly review tabs from `/personal/log` and `/personal/review`, and move `/gym/progress` in. Redirect old addresses. If not approved, keep the two header buttons.
  - [ ] Decide the "next step" wording so it does not compete with Today's quests. See open questions.
  - [ ] Change the Mind Gym row if `/gym` is retired.
- Design: tabs page. Phone: one column, tabs that fit or scroll in their own row. Desktop: same order, wider stat grids.
- Step: S10 (S03 supplies the time).
- Done when: hours on the Time tab equal logged plus active minutes for a test account with known data.

## /path — Today's Training

- Today: one session for the next checkpoint of the active path, with stage, week marks and links. Without a path it asks for a goal.
- Code: `app/(authenticated)/path/page.tsx`, `features/path/today/` (`components/TodaySession.tsx`, `actions.ts`).
- Loop: Practise.
- XP: "Training session", proof `self`, with minutes, key `path-session:<path>:<checkpoint>:<day>`. "Path checkpoint", proof `self`, key `path-checkpoint:<id>`. Each is a tick: 5 XP, at most 30 self XP a day. No difficulty.
- Skill: skill switch no. The XP goes to the active skill only when the area is its main area (S02, S04). Practice/Test no.
- Merge: none. `../MERGE_MAP.md` part E retires this as a home, only if the owner agrees.
- Change:
  - [ ] Add the Finish panel after "Mark as done", with one next step (`TodaySession.tsx`, `actions.ts`).
  - [ ] Add this app to `features/system/lib/loop.ts` and list it as logging its own minutes, so time beats add nothing here.
  - [ ] The Duty or Growth quest can link to this session.
  - [ ] Keep the session page working. Replace it as a home only when the owner agrees (S12).
- Design: Finish panel. Keep the current two columns on desktop and one on a phone.
- Step: S04 for the loop list, S03 for minutes, S12 for retiring. The Finish panel here has no step yet.
- Done when: marking a session shows the panel, logs once, and undo removes the entry.

## /path/coach — Coach circle

- Today: invite a person to follow a path, see your coaches, answer invitations, share a report.
- Code: `app/(authenticated)/path/coach/page.tsx`, `features/path/coach/`.
- Loop: none.
- XP: none. A person's comment or confirmation is not finished work by you.
- Skill: no. Practice/Test no.
- Merge: none (K02).
- Change: none planned in the steps. Only the menu place changes with S12. Keep who-can-see-what as it is.
- Design: current layout.
- Step: S12 for the menu only.
- Done when: the page is reachable from the new menu and invitations still work.

## /path/coach/view — Coaching a shared path: no change (sub-page of Coach circle; another person's path, no XP, no skill data added)

Never add the learner's rank, time or log to this view.

## /path/known — Get known

- Today: a list of your real work for the active path, a next idea, and a one-page profile. AI can draft a bio or post. Nothing is published.
- Code: `app/(authenticated)/path/known/page.tsx`, `features/path/known/`.
- Loop: none.
- XP: none today (no call to the log). No step adds it.
- Skill: no switch yet. Practice/Test no.
- Merge: G28 (Career), only if approved.
- Change:
  - [ ] Only if G28 is approved: becomes a tab on `/work/career` with a redirect. Stored data keeps its file and format.
  - [ ] Do not mix this profile with the new Profile page. This one is for one path and may be shown to others.
- Design: current layout, or a tab of the tabs page.
- Step: W07, only for the merge.
- Done when: old saved entries open at the old and new address.

## /path/map — Path map

- Today: stages and checkpoints to the goal, tick, edit, redraft with AI, switch or delete paths.
- Code: `app/(authenticated)/path/map/page.tsx`, `features/path/map/`.
- Loop: Plan.
- XP: none recorded from this page. `tickAction` in `map/actions.ts` does not write to the log, but the same tick on `/path` does.
- Skill: no. Practice/Test no.
- Merge: G04 (Goals), only if approved.
- Change:
  - [ ] Record the same "Path checkpoint" entry here, with the same key `path-checkpoint:<id>`, and remove it on untick (`features/path/map/actions.ts`). This is needed so work counts once and does not depend on the screen. W07 owns the folder but its card does not name this; see open questions.
  - [ ] Only if G04 is approved: becomes the "Path" tab on `/tasks/promise-land`, with a redirect.
  - [ ] Today's main quest links here.
- Design: current layout, or a tab of the tabs page.
- Step: W07.
- Done when: ticking on the map and on `/path` gives one log entry.

## /path/map/new — New path: no change (set-up form, no XP; if G04 is approved it opens from the Path tab)

## /path/recovery — Body and recovery

- Today: a daily body check (no AI), advice, week view, history with edit and delete.
- Code: `app/(authenticated)/path/recovery/page.tsx`, `features/path/recovery/` (`actions.ts`, `components/RecoveryApp.tsx`).
- Loop: none.
- XP: today "Body check-in", area `body`, proof `self`, key `body-log:<day>`. New: keep the entry with `scored: false`, so 0 XP (D6).
- Skill: no. Practice/Test no. Do not add learning notes.
- Merge: G30 (Body), only if approved.
- Change:
  - [ ] Set `scored: false` in `saveDayLogAction`.
  - [ ] No Finish panel.
  - [ ] Keep the note used by quests: low energy or pain today makes the Growth quest light.
  - [ ] Only if G30 is approved: becomes a tab on `/personal/body`, with a redirect.
- Design: calm variant. No quest pressure and no XP words.
- Step: S02 (scored), S06 (light quest), W08 (merge).
- Done when: a check-in shows in the log with 0 XP. Older days keep their old total.

## /settings — Settings: no change (redirects to `/settings/account`)

## /settings/account — Account and security

- Today: profile details, appearance, password and security.
- Code: `app/(authenticated)/settings/account/page.tsx`, `features/settings/account-security.tsx`, `appearance.tsx`.
- Loop: none.
- XP: none.
- Skill: no. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Add "Extra time in tests": off, 1.5 times or 2 times (F3). Results count fully.
  - [ ] Add "Time tracking": on or off, and "Delete time history" with a confirm step (S03). Say that only durations are kept and that time never gives XP.
  - [ ] Link to the Profile page.
- Design: one card per setting, as the page does now. The place is a recommendation; see open questions.
- Step: F3, S03, S08A.
- Done when: extra time changes the test clock on the server. With tracking off, no beat adds time.

## /settings/ai — AI and speech: no change (model profiles and speech; the judge and Examiner use these profiles)

## /settings/quest — Quest mode

- Today: two switches, Quest system and Quest interface. Both are off until chosen.
- Code: `app/(authenticated)/settings/quest/page.tsx`, `features/activity-log/components/QuestSettingsForm.tsx`, `lib/settings.ts`.
- Loop: none.
- XP: none. Switching changes the look and words, not the record.
- Skill: no. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Quest system is on when a person never chose (D5). People who chose Classic or off keep it (`lib/settings.ts`, with tests).
  - [ ] Update the text: the system now includes ranks, trials and three daily quests.
  - [ ] Quest interface stays its own choice.
- Design: current layout.
- Step: S02, S13.
- Done when: a new user sees quests on. A saved "off" stays off.

## /skills — Skills

- Today: the skill in use as a panel, other skills as rows, add, edit, switch, delete.
- Code: `app/(authenticated)/skills/page.tsx`, `features/skills-page/components/skills-page.tsx`, `features/master-subject/`.
- Loop: Plan.
- XP: none.
- Skill: it manages skills. No switch. Practice/Test no.
- Merge: G02 is homed on the skill record, only if approved.
- Change:
  - [ ] Every skill is a card with rank and time invested. Each opens `/skills/<id>`.
  - [ ] Each card links to "Subskills".
  - [ ] Empty state is "Choose a skill".
  - [ ] Add the Skill Guide: ask, suggest at most three, shape, apps, start. Nothing is saved until the person confirms. Adding by hand still works without AI (new `features/skills-page/guide/`).
  - [ ] With three or more skills in use, offer to archive one first. Do not refuse.
  - [ ] Add a suggested "main area" to the skill form (optional; old skills work without it).
  - [ ] Archive a skill and bring it back. An archived skill cannot be active and keeps log, rank and work.
- Design: skill cards with rank badge. Phone: one card per row. Desktop: a grid.
- Step: F2 (link), S04 (main area), S06A, S08, S08A.
- Done when: rank and time match the record. Leaving the guide half way saves nothing.

## NEW /skills/[id] — Skill record

- Today: does not exist. Practice log, The Edge, milestones, scores and skill tree are separate pages.
- Code: new `app/(authenticated)/skills/[id]/`, `features/skills-page/`, `features/practice/practice-log/components/`.
- Loop: Prove and Review.
- XP: none for viewing. Passing a trial writes `trial:<skillId>:<rank>`, proof `measured` (S07).
- Skill: one skill, from the address. Trials are a test: server clock, no hints.
- Merge: G02, home, only if approved.
- Change:
  - [ ] Header: skill, rank, level, time invested, next trial.
  - [ ] Tabs with `ToolTabsHub`: Overview, Subskills, Growth, Trials, Milestones, Scores, Practice, Skill tree.
  - [ ] Trials: a checklist of level, apps used, good results and subskill spread, with what is missing and a link. It never just says "locked". Say that an AI judges and show the reason for each rule.
  - [ ] Growth: first and latest check side by side, with the real answers. Say "no clear difference" or "no change yet" when that is the result.
  - [ ] Overview: offer the starting check once. Show learning notes, which the person can read and delete.
  - [ ] If G02 is not approved: each of the four old pages shows as a summary with a link.
  - [ ] Another person's skill id gives "not found".
- Design: tabs page with a header block and rank badge. Phone: header stacks, tabs scroll in their own row.
- Step: S07, S07A, S08.
- Done when: every tab opens from its direct address, and the ownership test passes.

## NEW /skills/[id]/subskills — Subskills

- Today: does not exist.
- Code: new `features/system/subskills/`, new `app/(authenticated)/skills/[id]/subskills/`.
- Loop: Plan.
- XP: none. Setting a stage by hand gives no XP and no trial credit.
- Skill: one skill, from the address. Each row has "Practise" and "Test".
- Merge: none. It moves into the record as a tab in S08.
- Change:
  - [ ] List 6 to 20 subskills with stage, best stage, last result, last day and weak point.
  - [ ] Add, rename, reorder, merge, archive, bring back. Delete only one without results.
  - [ ] AI suggestions from roadmap or skill tree; save only after confirm. The page works without AI.
  - [ ] Mark up to three as focus.
  - [ ] Mark a hand-set stage "set by you".
  - [ ] After 30 days untried, suggest a quick check. The stage stays.
- Design: list rows with a stage label in words. Phone: one card per subskill with two buttons. Desktop: rows in one list.
- Step: F2, then S08.
- Done when: the stage tests in F2 pass, renaming keeps history, another person's id gives "not found".

## NEW Profile (address not set; suggested `/profile`)

- Today: does not exist. The user menu shows name, email and roles.
- Code: new `features/profile/`, a new page, `features/identity/components/UserMenu.tsx`.
- Loop: none.
- XP: none.
- Skill: shows all skills. No switch.
- Merge: none.
- Change:
  - [ ] The page described under "Your profile" in `../HOW_IT_WORKS.md`. Numbers are read, never stored.
  - [ ] "About you": optional, can be emptied, sent to the AI with the skill's details. Say that on screen.
  - [ ] Archived skills, with "Bring back".
  - [ ] Add "Profile" to `UserMenu.tsx`.
- Design: one column of cards on a phone, two on desktop.
- Step: S08A.
- Done when: numbers equal those on Today and the skill record.

## /start — Start here (goal form)

- Today: one form for goal, minutes a day and kind of field. It saves a path and a skill.
- Code: `app/(authenticated)/start/page.tsx`, `features/goal/`.
- Loop: Plan.
- XP: none.
- Skill: it creates or updates one skill and makes it active. No switch.
- Merge: G04, only if approved: the form opens from the Goals page.
- Change:
  - [ ] After saving, offer the next setup parts: apps, starting check, first daily plan (same flow as the Skill Guide).
  - [ ] Change "Mind Gym" wording if that home is retired.
  - [ ] Respect the three-skills offer to archive.
- Design: one short form, one column on phone and desktop.
- Step: S06A for the setup link. The rest has no step yet.
- Done when: saving a goal leads to a first plan, and "Skip for now" still works.

## Main menu and navigation

- Today: the bar and drawer hold 16 areas (`features/navigation/lib/area-links.ts`). "My Path" and "Mind Gym" have their own sidebars. Settings in the drawer lists Account and AI, not Quest mode.
- Code: `features/navigation/`, `config/navigation-areas.ts`, `features/dashboard/lib/hubs.ts`, `features/menu-hubs/`, layouts.
- Loop: none.
- XP: none.
- Change:
  - [ ] Five areas: Today `/dashboard`, Train `/practice`, Skills `/skills`, Progress `/growth`, Tools `/general`.
  - [ ] Train groups: Think, Communicate, Language, Create, Learn, Remember, Test.
  - [ ] Chat and Agents stay in the top bar. Admin stays for admins. Search, pins and recent pages stay.
  - [ ] Add Profile and Quest mode to the settings entries (`nav-index.ts`).
  - [ ] Retire `/path`, `/gym`, `/utilities`, `/tools`, `/learn`, `/learn/tools` as homes only if the owner agrees, each with a redirect.
  - [ ] Keep My Path pages reachable: path map from Today's main quest and Goals; Coach circle and Get known from Skills or Tools.
  - [ ] Update `page-descriptions.ts`, search entries, `MOVED_ADDRESSES`, old pins and saved boards.
- Design: desktop bar with five links; phone drawer with the same five first. Follow DESIGN.md.
- Step: S12.
- Done when: every moved address reaches the right tab in one redirect; `catalog-stale.test.ts` and `category-nav.test.ts` pass.

## Open questions

- Tasks, Goals, Notes and Promise Land: which of the five areas holds them? The vision names food, money, notes and trip under Tools, not tasks or goals.
- Coach circle, Get known and Path map: under Skills, Tools or only linked? Not set.
- Profile address: not set. `/profile` is a suggestion.
- Settings: where do extra time and the time tracking switch go? This guide suggests Account.
- `/path`: part E says the session page stays, but `/path` is the session page. What address does the session keep?
- Path map ticks are not logged, path session ticks are. No step covers it.
- Finish panel on `/path`: it finishes training but no step card owns it.
- `/gym/progress` is said to move into Progress (G03) but is not in the group's app list. Move it only if G03 is approved?
- Progress and Today both give a "next step". Should Progress drop its own and point to the quests?
- Where does a trial run? Step S07 gives no page address; this guide assumes the Trials tab of the skill record.

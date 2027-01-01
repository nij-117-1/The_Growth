# Personal: feelings, body, food, money, notes and your own records

- **Area:** the `/personal` routes. Hub, body, feelings, food, money, motivation, notes, log, weekly review, decisions, promises, brain check-in and trip checklist.
- **Common changes:**
  - No page here gets a skill switch, subskill choice or Practice/Test switch.
  - No Finish panel, except for exercise (`/personal/body` and `/personal/body/timer`). Step W08.
  - Sleep, food, feelings, body check-ins and money are still logged, but with `scored: false` (D6, S02). The log shows them with 0 XP.
  - Deleting a record keeps removing its log entry, as it does today.
  - No XP or quest pressure on Feel pages. Feel and Money use the calm look (S13).
  - No learning notes are written for feelings, health, food, money or people.
  - No merge is approved. Every Decision cell in `../MERGE_DECISIONS.md` is empty today.
  - Moved addresses get redirects and updated links in S12.
- **XP words used below:** today a `self` entry gives 5 XP (at most 30 a day), `session` 20 and `measured` 30.
- Code paths are under `webui/src/`. Pages are in `app/(authenticated)/personal/`.

## /personal — Personal hub

- Today: a menu of the Personal category's apps.
- Code: `app/(authenticated)/personal/page.tsx`, `features/menu-hubs/components/CategoryHub.tsx`, `features/navigation/lib/app-categories.ts`.
- Loop: none.
- XP: none. It is a menu.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Fit it into the five areas. The plan puts food, money, notes and trip under Tools (`features/navigation/`, `config/navigation-areas.ts`). Do not remove this address before the new menu reaches every app on it.
  - [ ] Only for approved groups: show one entry per group.
- Design: keep the hub cards. Phone: one column. Desktop: grid.
- Step: S12.
- Done when: every app listed here today can still be reached from the menu and from search.

## /personal/body — Body Basics

- Today: a suggestion for today, a 7-day strip, sleep, water and plate habits, movement, a start check and data delete.
- Code: `features/body/components/BodyHome.tsx`, `features/body/actions.ts`, `features/body/lib/body.ts`.
- Loop: none.
- XP: today a movement entry is `self`, area body, with minutes, key `body-move:<id>`. Exercise should be `session`, flat 20 (`GAME_RULES.md`, "Who judges what"). A body check is `self`, key `body-check:<day>`. Water and plate habits log nothing. No difficulty.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G30, home, only if approved.
- Change:
  - [ ] Record a movement entry as `session` (`actions.ts`, `addMoveAction`). Same key.
  - [ ] Mark the body check `scored: false` (`actions.ts`, `saveCheckAction`).
  - [ ] After a movement entry is saved, show the Finish panel: XP and why, Body area, quest progress, one next step (`MoveForm` in `BodyHome.tsx`).
  - [ ] Keep the safety text and the data text.
  - [ ] Only if G30 is approved: tabs for Body, Sleep and "Body and recovery" (`/path/recovery`). Stored files stay as they are.
- Design: Finish panel. Tabs page only with G30. Phone: one column, "For today" first. Desktop: two-column cards as now.
- Step: S02, W08.
- Done when: a movement entry logs once and shows the panel. A body check shows in the log with 0 XP. Deleting an entry removes it from the log.

## /personal/body/sleep — Sleep

- Today: log a night, a 4-week trend, bedtime, wind-down ticks and a weekly experiment.
- Code: `features/body/components/SleepCoach.tsx`, `features/body/actions.ts`.
- Loop: none.
- XP: `self`, area body, key `body-sleep:<night>`. Must give 0 XP after S02. Wind-down and experiment ticks log nothing.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G30, only if approved.
- Change:
  - [ ] Set `scored: false` in `saveNightAction`.
  - [ ] Keep copying sleep hours to the recovery day log (`patchDayLog`).
- Design: no new blocks. A tab of the Body tabs page only with G30. Phone and desktop as now.
- Step: S02, W08.
- Done when: a saved night appears in the log with 0 XP and saving it again adds no second entry.

## /personal/body/timer — Exercise Timers

- Today: preset work and rest routines with sound. The person taps to save the minutes. `?preset=` picks a routine.
- Code: `features/body/components/IntervalTimer.tsx`, `features/body/lib/presets.ts`, `features/body/actions.ts` (`addMoveAction`).
- Loop: Practise.
- XP: saving records `body-move:<id>`, today `self`, area body, with minutes. Change to `session`, flat 20. No difficulty.
- Skill: no switch, no subskill. Practice/Test no. It is a timer, not a test.
- Merge: G07, only if approved. Home is `/think/focus-session`. This becomes the Exercise mode and keeps its own save action.
- Change:
  - [ ] Replace the "Saved" line with the Finish panel after a save. Keep the way back to Body.
  - [ ] Add this app to the list of apps that log their own minutes, so active minutes are not counted twice (`features/time/`).
  - [ ] Keep `?preset=` working, also if moved.
- Design: Finish panel. Phone: routine buttons, large clock, panel below. Desktop: routines in the side column as now.
- Step: S03, W08.
- Done when: one saved session shows once in the log and once in time. The panel shows after saving.

## /personal/brain-check-in — Brain check-in

- Today: about five minutes of memory, speed and reasoning, kept as your own baseline.
- Code: `features/gym/check/components/CheckIn.tsx`, `features/gym/check/actions.ts`.
- Loop: none.
- XP: `measured` (30 XP), area mind, key `gym:check:<id>`. No difficulty.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: none. It stays as it is (K02).
- Change:
  - [ ] None planned. From `RULES_V2_FROM`, S02 counts a scored entry without difficulty as Normal. This app stores no result on the log entry, so check what bonus it gets.
- Design: keep as now on phone and desktop.
- Step: S02 (rules only). No app step.
- Done when: one finished check-in logs once and its XP matches the rules.

## /personal/budget — My budget: no change to the page. Only its log entry `money-budget:<month>` becomes `scored: false` (`features/money/actions.ts`, S02). A tab of Money only if G32 is approved.

## /personal/calculators — Money Calculators: no change (logs nothing; a tab of Money only if G32 is approved)

## /personal/decisions — Decision journal

- Today: write what you expect from a decision, then compare it with what happened. Private. No AI.
- Code: `features/gym/decisions/components/Journal.tsx`, `features/gym/decisions/actions.ts`.
- Loop: Review.
- XP: `self`, area mind, keys `gym:decision:<id>` and `gym:decision-check:<id>`.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G11, only if approved. Home is `/think/foresight-trainer`.
- Change:
  - [ ] Only if G11 is approved: show it as a choice or tab there. `MERGE_MAP.md` does not list G11 under "Choose first", so it is a tab. Keep the private text private: send nothing to AI.
  - [ ] Fix the back link and page title if it moves.
- Design: Tabs page with G11. Otherwise keep as now.
- Step: W02.
- Done when: old decisions still open, and saving or checking one logs once.

## /personal/feel — Feeling Exercises

- Today: a one-step "How are you right now?" flow, your record, and cards for the feeling tools and related apps.
- Code: `app/(authenticated)/personal/feel/page.tsx`, `features/gym/feel/components/HowNow.tsx`, `YourRecord.tsx`, `features/gym/components/AppHub.tsx`.
- Loop: none.
- XP: none from this page itself.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G29, home, only if approved.
- Change:
  - [ ] No Finish panel, no XP text, no quest text.
  - [ ] Keep "Stressed now" one tap away here and on Today.
  - [ ] Only if G29 is approved: tabs for Stressed now, Pause, Wait ten minutes, Bounce back, Check-in, Patterns and Motivation. Keep the directory of the other feeling exercises (`/gym/x/...`). Nothing is lost.
- Design: Tabs page with G29, calm variant. Phone: the one-step flow first. Desktop: same order, cards in a grid.
- Step: W08, S13.
- Done when: every card target still opens and "Stressed now" is one tap from Today.

## /personal/feel/bounce-back — Bounce back

- Today: after a setback, keep the lesson and plan a retry. Later record how the retry went.
- Code: `features/gym/feel/components/BounceBack.tsx`, `features/gym/feel/actions/inner.ts`.
- Loop: none.
- XP: only the retry is logged: `bounces:<id>`, `self`, area discipline.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G29, only if approved.
- Change:
  - [ ] Set `scored: false` in the shared `log` helper in `inner.ts`. It covers every feeling entry from that file.
- Design: calm, as now. A tab only with G29.
- Step: S02, W08.
- Done when: a retry shows in the log with 0 XP.

## /personal/feel/check-in — Emotion Check-in

- Today: pick a feeling and its strength, then see past check-ins. Not sent to AI.
- Code: `features/gym/feel/components/CheckIn.tsx`, `features/gym/feel/actions/checkin.ts`.
- Loop: none.
- XP: `checkin:<id>`, `self`, area discipline.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G29, only if approved.
- Change:
  - [ ] Set `scored: false` in `saveCheckInAction`.
- Design: calm, as now. A tab only with G29.
- Step: S02, W08.
- Done when: a check-in logs with 0 XP, and deleting it removes the entry.

## /personal/feel/patterns — What helps me

- Today: patterns counted from saved check-ins and moments, a weekly note and a monthly self-rating.
- Code: `features/gym/feel/components/Patterns.tsx`, `features/gym/feel/actions/inner.ts`.
- Loop: Review.
- XP: the weekly note logs `notes:<id>`, `self`, area discipline. The rating logs nothing.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G29, only if approved.
- Change:
  - [ ] The weekly note becomes `scored: false` through the `inner.ts` helper.
  - [ ] Update the link to `/personal/log` if the log moves under Progress.
- Design: calm, as now. A tab only with G29.
- Step: S02, S10 (link), W08.
- Done when: a weekly note logs with 0 XP and the activity log link works.

## /personal/feel/pause — Pause and Reframe

- Today: a short breathing timer with before and after strength, and your past pauses.
- Code: `features/gym/feel/components/Breathing.tsx`, `PauseRecord.tsx`, `features/gym/feel/actions/inner.ts`.
- Loop: none.
- XP: a saved moment logs `moments:<id>`, `self`, area discipline.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G29, only if approved.
- Change:
  - [ ] The moment becomes `scored: false` through the `inner.ts` helper.
- Design: calm, as now. A tab only with G29.
- Step: S02, W08.
- Done when: a saved pause logs with 0 XP.

## /personal/feel/stress — Stressed now

- Today: breathe, write what is on your mind, pick one thing. Picking records a "Stress sort".
- Code: `features/gym/feel/components/StressNow.tsx`, `features/gym/feel/actions/inner.ts` (`recordDrillAction`).
- Loop: none.
- XP: `drill:stress:<random id>`, `self`, area discipline. The written text is not sent to the log.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G29, only if approved.
- Change:
  - [ ] The entry becomes `scored: false` through the `inner.ts` helper.
  - [ ] Keep it one tap from Today. With G29, the direct link opens this tab with no extra step.
- Design: calm, as now. Large targets on the phone.
- Step: S02, S09, W08.
- Done when: it opens from Today in one tap and logs with 0 XP.

## /personal/feel/wait — Wait ten minutes

- Today: park an angry reply or urge, wait ten minutes, then decide.
- Code: `features/gym/feel/components/WaitTen.tsx`, `features/gym/feel/actions/inner.ts`.
- Loop: none.
- XP: `self`, area discipline: a moment (`moments:<id>`) or a drill (`drill:wait:<random id>`).
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G29, only if approved.
- Change:
  - [ ] Both entries become `scored: false` through the `inner.ts` helper.
- Design: calm, as now. A tab only with G29.
- Step: S02, W08.
- Done when: both ways of finishing log with 0 XP.

## /personal/food-diary — Food Diary

- Today: after consent, log meals and supplements, see day and week nutrients and a calorie target.
- Code: `features/tools/food-diary/components/FoodDiaryPage.tsx`, `features/tools/food-diary/actions.ts`.
- Loop: none.
- XP: one entry a day, `food-day:<day>`, `self`, area body.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G31, home, only if approved.
- Change:
  - [ ] Set `scored: false` in `saveMealAction`.
  - [ ] Only if G31 is approved: tabs for Diary, Nutrition, Ingredients and Recipes. A scanned meal or a cooked recipe can be added to the diary. Keep the consent step before anything is saved to it.
- Design: Tabs page with G31. Phone: one column. Desktop: day and meals beside vitamins, as now.
- Step: S02, W08.
- Done when: a food day logs with 0 XP, and nothing reaches the diary without consent.

## /personal/ingredients — Ingredients Checker: no change (logs nothing; a tab of Food only if G31 is approved)

## /personal/log — Activity log

- Today: totals, a calendar and a timeline of finished work, as Classic or Quest view.
- Code: `app/(authenticated)/personal/log/page.tsx`, `features/activity-log/components/` (`QuestSummary`, `ClassicSummary`, `History`).
- Loop: Review.
- XP: none. It only reads.
- Skill: no switch, no subskill. It shows all skills. Practice/Test no.
- Merge: G03, only if approved. Home is `/growth`.
- Change:
  - [ ] Unscored entries show with 0 XP, not hidden (`History`; not checked).
  - [ ] In Quest view, show the real three quests, not the first three of Today's list (`loadQuests` in the page).
  - [ ] The empty text says ticking a task adds a line. That is true only after S01.
  - [ ] Only if G03 is approved: move it to a Log tab on Progress and redirect, keeping the `source` and `area` filters.
- Design: Tabs page with G03. Phone: one column. Desktop: summary, calendar, timeline as now.
- Step: S01, S02, S10.
- Done when: a ticked task appears, an unscored entry shows 0 XP, and old filter links still work.

## /personal/money-first-step — Money

- Today: one yes or no question at a time, ending in a first step. Can add a money path. Links to practice month, calculators and budget.
- Code: `features/money/components/MoneyShell.tsx`, `StartCheck.tsx`, `features/money/actions.ts`.
- Loop: Plan.
- XP: the check saves and logs nothing. The practice month on `/money/practice` logs `money-practice:<day>`, `session` (20 XP), area life.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G32, home, only if approved.
- Change:
  - [ ] Money entries become `scored: false` (`features/money/actions.ts`).
  - [ ] Only if G32 is approved: replace the link row in `MoneyShell.tsx` with `ToolTabsHub` tabs and redirect old addresses. The links in `features/money/lib/check.ts` follow.
- Design: Tabs page with G32, calm variant. Phone: one question on screen. Desktop: same, wider.
- Step: S02, W08, S13.
- Done when: all four money pages are reachable from here and no money entry gives XP.

## /personal/motivation — Motivation & Reflection

- Today: two tabs, Quote and Reflect, made by AI. Results can be saved to Notes.
- Code: `features/learning/motivation/components/pages/`, `features/learning/motivation/lib/generate.ts`.
- Loop: none.
- XP: none. Nothing is logged.
- Skill: no switch, no subskill. Practice/Test no. Today the active skill is still sent to the AI, because `generate.ts` uses the learning `runStructured`.
- Merge: G29, only if approved.
- Change:
  - [ ] Decide whether the skill should still be sent (see open questions). Change nothing until then.
  - [ ] Only if G29 is approved: make it a Feel tab. Keep Quote and Reflect reachable by direct address.
- Design: Tabs page, as now.
- Step: W08.
- Done when: both tools work from their direct addresses.

## /personal/motivation/quote — redirect to `/personal/motivation?tool=quote`. No change unless G29 moves the target.

## /personal/motivation/reflect — redirect to `/personal/motivation?tool=reflect`. No change unless G29 moves the target.

## /personal/notes — Notes: no change (a plain tool that logs nothing; stays as it is, K02)

## /personal/nutrition — Vitamin & Nutrition Checker

- Today: AI estimate of nutrients from a label, photo or list.
- Code: `features/tools/nutrition/components/pages/NutritionPage.tsx`, `features/tools/nutrition/actions/analyze.ts`.
- Loop: none.
- XP: none. It is a tool and logs nothing.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G31, only if approved.
- Change:
  - [ ] Only if G31 is approved: make it a Food tab and add "Add to diary" on a result. It uses the diary's own action, with consent, after the person checks the numbers.
- Design: Tabs page with G31. Otherwise as now.
- Step: W08.
- Done when: without approval nothing changes. With it, an added meal appears in the diary once.

## /personal/promises — Promises I made

- Today: write promises, check them weekly, mark kept or missed.
- Code: `features/people/components/Promises.tsx`, `features/people/actions.ts`.
- Loop: Review.
- XP: "Kept a promise", `tools:promise:<id>`, `self`, area people. Reopening or missing removes it.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G04, only if approved. Home is `/tasks/promise-land`.
- Change:
  - [ ] Keep the log rule as it is.
  - [ ] Only if G04 is approved: make it the "Promises to others" tab and redirect. Edit only the promise parts of the shared `features/people` folder.
- Design: Tabs page with G04. Otherwise as now.
- Step: W07.
- Done when: old promises still open and a kept one logs once.

## /personal/recipe-finder — What Can I Cook?

- Today: recipes from a photo or list of food, a cook mode, and "made it" saved to a cookbook.
- Code: `features/tools/recipe-finder/components/pages/RecipeFinderPage.tsx`, `features/tools/recipe-finder/cookbook/actions.ts`.
- Loop: none.
- XP: "Cooked a dish", `tools:dish:<id>`, `self`, area life.
- Skill: no switch, no subskill. Practice/Test no.
- Merge: G31, only if approved.
- Change:
  - [ ] Only if G31 is approved: make it a Food tab and offer "Add to diary" for a cooked dish. A dish has no nutrient numbers today, so the person reviews an estimate first.
  - [ ] Decide whether a cooked dish counts as food and so gives no XP (see open questions).
- Design: Tabs page with G31. Otherwise as now.
- Step: W08.
- Done when: the cookbook still opens and a saved dish logs once.

## /personal/review — Weekly Review

- Today: look back at this or last week, see the week's facts, pick one change.
- Code: `app/(authenticated)/personal/review/page.tsx`, `features/growth/components/WeeklyReviewForm.tsx`, `WeekRecapPanel.tsx`, `PastReviews.tsx`.
- Loop: Review.
- XP: none. Saving a review logs nothing.
- Skill: no switch, no subskill. It covers all skills. Practice/Test no.
- Merge: G03, only if approved. Home is `/growth`.
- Change:
  - [ ] Only if G03 is approved: move it to a Weekly review tab on Progress and redirect, keeping `?week=`.
  - [ ] Update the links in `WeekRecapPanel.tsx` if `/path` or `/gym` are retired.
- Design: Tabs page with G03. Phone: form first. Desktop: form beside the week's facts.
- Step: S10, S12.
- Done when: old reviews still show and an unreadable file never shows an empty form.

## /personal/trip-checklist — Trip checklist: no change (completing it logs `tools:trip:<id>`, `self`, area life; stays as it is, K02)

## Open questions

- Money practice is `session` (20 XP) today. D6 says money gives no XP, but S02 names only "budget". Should the practice month be unscored too?
- "Cooked a dish" is logged as area life. Does it count as food (no XP)?
- `GAME_RULES.md` gives exercise a flat 20, but the code logs `self`. This guide has W08 change it. Should S02 do it earlier?
- Is the Brain check-in a "check-in" that should be unscored, or scored practice? It gives 30 XP today.
- Motivation sends the active skill to the AI, but Feel pages have no switch. Should it stop?
- The five areas put food, money, notes and trip under Tools. Where do Feel, Body, decisions and promises sit?
- Does the Feel calm rule also cover Body and Food (calm look, no quest pressure)?

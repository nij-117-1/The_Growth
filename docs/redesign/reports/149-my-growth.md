# 149 My Growth (/growth)

Status: done for the design change. The Playwright spec is partly verified (see below).

## Goal
Show the person whether they are getting somewhere, and give one clear next step. Used daily or weekly by a learner or someone building a habit.

Is it achieving it: Partly. The next step card was clear. But the page was twelve equal counter tiles, mostly zeros for a new account, with no view of the week. Nothing showed progress over time.

## What was wrong
- Twelve equal tiles in three groups. For a new account almost all read "0", so the page looked empty and gave no reason to act.
- No record of what was finished on each day, so "am I getting somewhere" was not answered on screen.
- Today's four counts had the same weight as lifetime counts.
- Habits today showed "done" with no "so far", which read oddly.

## What changed
- New "This week" strip: seven day cells (oldest to today) showing how many things were finished each day. Habits, tasks and practice days are counted. Today's cell is ringed. The summary reads "N finished on M of 7 days".
- Phones get a short list under the strip naming each active day and what was done, since the cells are narrow.
- Empty week: a plain line on what fills a day, plus a labelled example ("Example, not your data").
- Today is now four rows (label, note, value, arrow) instead of four tiles. Same four links.
- "Habits today" note is "done so far".
- Loading skeleton now matches the new layout.
- Next step, header buttons, Last 7 days, Overall, My Path and Mind Gym cards are unchanged. No feature removed.
- "Adopted design" comment added at the top of GrowthOverview.tsx.

Files: components/GrowthOverview.tsx (edited), components/WeekStrip.tsx (new), lib/week-strip.ts and lib/week-strip.test.ts (new), lib/week-days.ts (new, server-only loader), app/(authenticated)/growth/page.tsx and loading.tsx (edited), test_setup/e2e/specs/growth.spec.ts (edited).

## Not changed on purpose
- lib/data.ts (loadGrowth) is shared with Today, Weekly Review and the agent, so it is untouched. The strip has its own read. This means habits, tasks and practice files are read twice on this page. Cheap, but worth merging later.
- The strip leaves out memory reviews, My Path sessions and the activity log: none gives a per-day count without double counting or a new reader.

## What I verified
- Type check (tsc --noEmit -p webui): no errors anywhere in the tree at the time of the last run.
- Unit tests: lib/week-strip.test.ts, 6 of 6 pass (node:test, jiti command from webui/AGENTS.md).
- Screenshots at 1366 and 390, light and dark, empty and filled (fake data in the QA data folder for qa149 only): no sideways overflow. Checked visually.
- Filled counts match seeded data (for example Tue 29: 2 habits, 2 tasks).
- Each link on the page reaches its page: Overdue tasks, Weekly review, Activity log, Mind Gym (checked by script with qa149).
- The new strip assertions (heading, seven list items, summary text) pass when checked directly with a script.

## What I did not verify
- Playwright spec: 2 to 3 of 6 tests fail in every run, at sign-in (redirect to /login), so the spec's pass/fail does not reflect this page. The strip test has not passed under Playwright yet.
- Keyboard walk-through, screen reader output, contrast ratios (not measured), reduced motion (no motion added).
- Behaviour when a source cannot be read (the "Could not load" text is in code only, not seen on screen).
- Dev-only Next.js badge overlapped content in some screenshots. It is not part of this page.

## Shared requests
- Login form: the failing sign-ins redirect to /login?username=...&password=... with the password in the URL. This is a form submitting before hydration (a GET). Please check it. I did not change the login form, as instructed.
- Optional: merge the duplicated reads (lib/data.ts and lib/week-days.ts) when the page moves to a database.

## Open decisions for the owner
- Should the day cells link to the day in the activity log? Not done: the log has no day view to link to yet.
- Should the example in the empty strip stay? It is fake data, labelled as such.
- Primary green text contrast (see 001-foundation) also applies to the "Open today" and "Add a goal" buttons.

## Re-run (paused)
- growth.spec.ts: 6 of 6 passed on QA with qa149. The sign-in failures above did not recur. One test was renamed to "a Today row opens the page it belongs to" (spec only).
- Not re-run: screenshots. Paused.
- Resume (partial): screenshots not captured; the resumed run was stopped before it finished.

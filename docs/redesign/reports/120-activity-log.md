# 120 Activity log (/personal/log)

Status: done, with the open items listed below.

## Goal
Show a person proof they are getting somewhere: how much they completed lately, against the week before, and where to go next. Also a clear history they can scan. Works on desktop (1366 and up) and phone (390).

Is it achieving it: Partly. Totals and the 12-week calendar were there, but the three period cards stretched to full height with mostly empty space on desktop, there was no comparison, the timeline repeated the full date on every row (one long list of 100 rows), and the empty state had no real example.

## What changed
- Summary: one "How much you completed" panel (Today, Last 7 days, Last 30 days) with the count for the 7 days before, and an "Open today's list" button, beside "Effort by area". Both panels top-align on desktop, so neither stretches to the other's height.
- Timeline: grouped by day, newest first. Each day is a card with its date and count; rows show label, app, area and minutes or score. On wide screens the day cards sit in two columns.
- Calendar: cells are larger on desktop, with a Fewer to More legend and "Active on N of 80 days".
- Empty state: a labelled example row ("Example, not your data") and the same link to today's list.
- A filter with no matches now offers "Clear filters".
- Page sorts newest first itself, so the order no longer depends on how the file was stored.
- Kept: props, URLs and filter links, the Quest view, the 100-row limit, the view switch.
- Removed: nothing. No streak counter was added, on purpose: a streak that resets can shame.

New pure helpers in `features/activity-log/lib/entries.ts` (additive; `summarize` and `calendar` unchanged, since the skill workspace also uses them): `previousWeek`, `newestFirst`, `groupByDay`.

## Verified
- Screenshots of qa120 at 1366 and 390, light and dark, with filled data (59 fake entries), empty data, a no-match filter, and the Quest view. No sideways overflow, no console errors.
- Read the filled, empty and phone images after each change; fixed the desktop single-column timeline.
- `npx tsc --noEmit -p .` in webui: no errors.
- `node:test` via jiti with a `@` alias: `log-page.test.ts` 7 of 7 (3 new), `activity.test.ts` 6 of 6, `settings.test.ts` 3 of 3.
- Playwright `personal-log.spec.ts` (e2e256, QA server): updated spec adds two tests. Full run: 5 of 6 passed. The one failure was the Quest switch heading (not found after clicking Quest); it passed on a targeted rerun, so it looks like a timing flake on the server action. Not fixed.

## Not verified
- Keyboard walk-through and a screen reader pass.
- Contrast was not measured. The highlighted "Last 7 days" tile uses a tinted primary background.
- Real user data (only fake data in the QA folder for qa120).
- Quest view phone layout (desktop only, and it is unchanged apart from the shared page header).
- `loading.tsx` skeleton still shows the old shape (not updated).
- The plain jiti command fails on `@/` imports, and `store.test.ts` needs `server-only`. Both are known before this run; I used the alias option instead.

## Shared requests
None.

## Open decisions for the owner
- Filters: both chip rows are always visible, which takes about five lines on a phone. Collapsing them behind a "Filter" disclosure would save space but hide them on desktop too. I left them visible.
- Calendar is still small on desktop (12 weeks at 20px). Making it larger means more height.
- Whether to keep the example row in the empty state, or use a real sample of the user's own work instead.

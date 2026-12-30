# 074 80/20 Topics (/learn/pareto-topics, new, [id])

Goal: a learner new to a field finds the few topics that cover most of the work, keeps the ones they will learn, and moves to study. Today the page does this in principle; the weak point was that the headline showed how much of the work the whole list covers, not how much the learner has committed to, and the detail page spread its actions over three rows.

## What was wrong
- The detail headline said "About 90% of the work" for all topics, which says nothing about what the learner will do.
- The list cards gave no sense of progress; the meta line was cut off on desktop ("Updated 2…").
- The detail header used three rows on phones: title, back link with a delete icon, and the Edit button wrapping alone.
- The new-list form opened blank on the first visit, with no example of what comes back.
- Load errors on the list were plain text with no retry.

## What changed
- Detail: headline is "Kept topics cover about N% of the work", with a bar of one segment per topic (kept filled) and a "Next: <first kept topic>" with a Study daily link (existing handoff). The all-topics total stays as a second line.
- Detail: Back, Edit details and Delete now share one row.
- List: each card shows a progress bar, "2 of 5 topics kept · about 50% of the work", and a wrapping date.
- List: empty state gives a worked example. Load error uses the shared ErrorState with Try again.
- New list: three example chips (Data analysis, Home electrics, Spanish for travel) fill field and goal; they hide once the field has text. A line says what comes back.
- Title blocks on the list and new pages use the shared PageHeader.
- Added a loading skeleton for [id].
- New pure helper `barSegments` (and tests) in `lib/coverage.ts`; new `CoverageBar` component.
- Unchanged: saving, ticking (instant with rollback), Find more, edit with "Save only" or "Find new topics", export, delete with confirm, AI disclosure text, stored data format, not-found screen.
- The "Adopted design" comment is at the top of ParetoListDetail, ParetoListsView and ParetoNewView.

## Verified
- Type check: `npx tsc --noEmit -p .` exits 0.
- New tests: `lib/coverage.test.ts` (7 tests) pass with node:test.
- Screenshots on QA (qa074, seeded with a subject and two lists in the QA data folder only): list, detail and new page at 1366 and 390, light and dark. No sideways overflow, no console errors.
- Playwright on the three 074 specs: 14 of 15 passed. The one failure (draft kept after reload) passed on rerun; it looks like a timing flake under load.

## Not verified
- Generate topics and Find more topics: they call the model, which fails on QA. The error state shown is the existing one; the filled result after generating was not seen on screen.
- Retry on a real list load error (not triggered).
- Keyboard walk-through and screen reader.
- Contrast of the kept/unkept bar segments was not measured.
- Phone "Find more topics" sticky bar overlaps the last card until scrolled to the end, as before.

## Shared requests
- None.

## Open decision for the owner
- The no-subject state still sends people to Learning. A direct "Add subject" action on this page would be quicker, but it touches the master-subject feature, so it was left.

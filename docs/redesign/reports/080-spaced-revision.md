# 080 Spaced Revision (/remember/memory-revision, [id], sets)

Goal: a learner sees what is due, recalls a saved set, reveals it, grades it, and moves on to the next due set, with no guessing about what happened.

## What was wrong
- Partly achieving the goal. The Today page and the sets list got people in quickly.
- The set page showed two headings above the set title ("Spaced Revision" and the set name).
- The set page header was left-aligned, but the content below was centred in a narrower column, so the two did not line up.
- Recall was only "say or write it down". There was nowhere to write, so the self-check left no trace.
- Early grades showed "no change" under each button, which did not say what happens.
- The set's place in today's queue was not shown.
- The empty saved-sets state gave no example.

## What changed
- Recall box before the reveal: type what you remember. On reveal, a plain word check says "Your recall covered 2 of 3 items", and the items not covered are pre-ticked under "Missed". The learner can change them. Typed text stays in the page; it is not saved and not sent to a model.
- Set page: one heading (the set title) with a small "Spaced Revision" label. The back link and content share the left edge of the other Remember pages. The loading skeleton matches.
- Header shows "Set 2 of 2 due today" while a due set waits for a grade.
- Early grades show "keeps date" (aria: "keeps the review date") instead of "no change".
- Saved sets empty state uses the shared `EmptyState` with a real example ("The 8 planets in order").
- New `lib/recall.ts` (pure word match) with `lib/recall.test.ts` (9 tests).
- Kept: all four grades and keys 1 to 4, the scheduler, missed items to the question bank, retention plan ticks, Listen, explanation, edit, two-tap delete.
- Removed: nothing.

## Verified
- `npx tsc --noEmit -p .` in webui: 0 errors.
- `node -e "require('jiti')(process.cwd())('./src/features/learning/memory-revision/lib/recall.test.ts')"`: 9 of 9 pass.
- QA screenshots at 1366 and 390, light and dark, on seeded account qa080 (4 fake sets): list, set not due, set due with recall box, revealed, graded, saved sets filled and empty. No sideways overflow and no console errors.
- Scripted flow on both widths and both themes: type recall, check (3 of 4 covered), one item ticked, Good, "Recorded. Next revision in 1 day."
- Playwright, the three `remember-memory-revision*` specs, against the QA server with `E2E_DATA_DIR=/tmp/opencode/qa/data`: 16 of 19 passed on the first run. The 3 failures (sign-in redirect, an aborted navigation, a link click that did not navigate) passed on rerun. All 19 have now passed.
- Spec updates: `remember-memory-revision.spec.ts` (heading check), `remember-memory-revision-id.spec.ts` (heading check, new recall test), `remember-memory-revision-sets.spec.ts` (empty-state copy, status and link selectors).
- Note: the specs default to `/tmp/opencode/e2e-data`, which the QA server does not read. Set `E2E_DATA_DIR` to the QA data folder when running against 8120.

## Not verified
- The first-run failures were not diagnosed beyond the error text; they look like environment flakiness under load from parallel runs.
- Screen reader, keyboard walk through the recall box, and contrast (not measured).
- Real data; only fake QA data was used.
- Pre-ticked matching is rough: "Paris" does not cover a "France" item. Synonyms do not match.

## Shared requests
- `features/navigation/components/Breadcrumbs.tsx` line 25: on `/remember/memory-revision/sets` the last crumb reads "Details" because "sets" is not a known segment. Please map "sets" to "Saved sets" (shared code, not edited here).

## Open decisions for the owner
- Pre-ticked "Missed" items: keep them as suggestions (current) or leave all unticked?
- Word check strictness: currently every main word of an item must appear. A looser rule would also count partial matches.

# 125 Recipes (What Can I Cook?), /personal/recipe-finder

Status: done for the design and code; the end-to-end run was partly blocked by sign-in flakes on the QA server.

## Goal
Help a person decide what to cook from the food they already have, and see the few things they would still need to buy. Used at home, often on a phone, with a photo or a typed list.

## Is today's page achieving it?
Partly. The results were usable, but:
- The model's reading of the photo (what it "saw") was in a collapsed list at the bottom. A wrong item could not be fixed, so the person had to retype the list and start again.
- Each recipe listed "To buy" items, but nothing added them up across recipes, so the shopping need was not visible.
- The empty form asked for food with no example to tap. A first try needed a typed list or a photo.

## Ideas considered (inventor)
- Sharp: an editable "check what I saw" with search again. Built.
- New way: remember the pantry across visits. Not built: needs a storage design and a decision on what is kept.
- Moonshot: a live fridge camera read. Not built: needs a device and a privacy review.

## What changed
- Food check at the top of the results: items as chips, each with a 44px remove button on phones; an "Add a food you have" box; "Search again with this list". Search again sends only the corrected list and drops the photo, so removed items cannot come back. The page says so.
- Shopping list across all recipes (collapsed, sorted by how many recipes need each item, case-insensitive merge).
- "Fill in an example list" link in the empty form. It only fills the box; nothing is sent until Find Recipes.
- New `lib/food-list.ts` (pure helpers) with `lib/food-list.test.ts`.
- `RecipeFinderPage.tsx` search split into `startSearch` (explicit inputs) so re-search and the form share one path.
- "Adopted design" comment added above `RecipeFinderPage`.
- Spec `personal-recipe-finder.spec.ts`: two tests added (example link; food check remove/add), and a network-idle wait before the validation click.
- Nothing removed. The old "What I can see" list still shows if no re-search handler is passed.

## What I verified
- `node --test` style run of `food-list.test.ts` via jiti: 7 of 7 pass.
- `npx tsc --noEmit -p .` in `webui/`: 0 errors in the whole project.
- Screenshots (QA, account qa125) at 1366 and 390, light and dark, empty and filled (seeded fake result): no sideways overflow, no console errors.
- Interaction (script): removed an item, added one, pressed Search again. The AI call failed as expected in QA; the error showed in an alert and the corrected list was kept.
- Playwright (temporary copy of the spec with account qa125, since the spec's own account fails sign-in): 7 of 8 passed in one run, 8 of 8 passed on a previous run before the wait was added. Failures in later runs were sign-in timeouts at the `/login` redirect, not assertion failures.

## What I did not verify
- Screen reader and keyboard walk-through of the food check.
- Contrast of the new chips and the remove buttons was not measured.
- The Search again and Find Recipes AI results with a real model (QA has dummy keys).
- Tablet width.
- Whether the shopping list is worth its space on phones; it is collapsed by default.

## Shared requests
None.

## Open decisions for the owner
1. The spec uses account `e2e266`, which fails sign-in on the QA server (the password probably differs). I did not change it. Confirm whether the spec should move to a QA account such as `qa125`.
2. A second copy of `test_setup` exists at `/home/coder/test2/test_setup`, outside the repo. Runs from there use an older spec. Playwright must run from `The_Growth/test_setup`.
3. Pantry memory across visits (the "new way" idea) needs an owner decision on what is stored.

## Re-run

Status: done for the re-run (resumed). No app code changed in this re-run.

What was wrong
- The committed spec signs in as e2e266, which is not on QA. Sign-in fails there, which explains the earlier sign-in timeouts.

Verified (QA account qa125; a temporary copy of the spec with the account swapped, deleted afterwards)
- personal-recipe-finder.spec.ts: 8 of 8 pass in one run. The earlier run was 7 of 8, with the failure a sign-in timeout.
- The earlier screenshots and food-list tests stand. They were not re-run now.

Not verified
- The committed spec as e2e266 (not on QA).
- New screenshots in this pass.
- Search again and Find Recipes with a real model (QA keys are dummy).
- Tablet width.
- Screen reader and keyboard walk of the food check.
- Contrast of the new chips and remove buttons.

Shared requests
None.

Open decisions
- Move the spec from e2e266 to qa125? Still open (see item 1 above).
- The earlier open decisions 2 and 3 still stand.

### Resumed
- Screenshots as qa125, light and dark, empty state, phone 390 and desktop 1366: signed in, no sideways overflow, no console errors.
- Filled state (fake stored result, the spec's seed): desktop light shows "Check what I saw" with the food check. Phone dark needs "View last result" first; the food check then shows, with chips and remove buttons that fit and no sideways overflow.
- Recheck: personal-recipe-finder.spec.ts as a qa125 copy (copy deleted afterwards): 8 of 8 pass.
- Still not verified: the committed spec as e2e266, real model results, screen reader and keyboard walk, tablet width, contrast of the new chips.

# 124 Ingredients Checker (/personal/ingredients)

Goal: a shopper or cook photographs or types a packaged food's ingredients and, in one glance, learns whether it is a concern for them (score, things they avoid, allergens), then can check the next product without retyping their avoid list.

## Was it achieving the goal?
Partly. The form was clear and the empty state had a real example, but:
- the answer was spread over several sections; nothing said the verdict in one line;
- a first visit had an empty text box and no quick way to try the tool;
- after a result, the only way to check the next product was to clear the fields by hand (the avoid list was lost with DraftStatus reset);
- the loading text ("Reading label…") did not say what happens next.

## What changed
- Result opens with one line from `resultHeadline()` (new `lib/headline.ts`): "Contains N things you avoid." (red), "Lists N allergens. Read the label…", "Lower health level (2 / 5)…", "Few concerns found on this label." It is worked out from the saved result, so it survives a reload. It never says a product is safe.
- The AI disclaimer and the score badge stay, below the line.
- "Use an example list" button under the empty text box fills the sample list (hidden once text exists).
- "Check another product" under the result clears photo, text and last result, and keeps the avoid list.
- Loading label: "Reading the list, then scoring it…".
- Design comment added at the top of `IngredientsPage`.
- Unchanged: stored keys (`tools.ingredients.v1.*`), server action, prompts, schema, output format, Reset, Stop waiting, copy/download/regenerate.

## Verified
- `node --test` style run of `lib/headline.test.ts`: 6 of 6 pass.
- `tsc --noEmit`: no errors in the ingredients folders (project has 2 errors, both outside this app).
- QA screenshots (qa124, seeded fake result): desktop 1366 and phone 390, light and dark. No sideways overflow, no console errors. Phone touch targets 44px for the new buttons.
- Behaviour on desktop: example fills the box and the button goes away; "Check another product" clears text and result and keeps the avoid list.
- Loading state on screen: new label shown, input kept.
- Playwright `personal-ingredients.spec.ts`: 7 of 7 pass with `--retries=2`. Added one test for the example button. Also changed the validation test to wait for network idle before clicking (it clicked before hydration on the dev server). Without retries, runs failed at sign-in (the login click stayed on "Signing in…" while the QA dev server was recompiling). Shared test helper not changed.

## Not verified
- Error state: the Analyze call was still pending after 120 s on QA, so no error banner was seen on screen.
- Filled photo path and a real model result (no model on QA; result was seeded in localStorage).
- Screen reader and keyboard walk-through of the new buttons; contrast of the new headline tones was not measured.
- The example button on a phone (seen only in code, plus the desktop screenshot).

## Not done (ideas, not built this run)
- A history of checks (product, score, date) so a person can see patterns. It needs a per-user store and a decision on what to keep; not started.

## Shared requests
None.

## Open decisions for the owner
- On phones the result shows "Check another product" and "New query" one above the other. They do similar things. Merge them, or keep both?
- White text on the primary green "Analyze Ingredients" button: same contrast question as 001 (not measured here).
- Should "Check another product" ask for confirmation? It drops the last result (no confirm, because it is a single slot and the avoid list is kept).

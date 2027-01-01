# Recipes (What Can I Cook?): requirements

Status key: Built (in code and reachable), Partial, Not built, Unknown.

## Functional

**RECIPES-FR-01: Suggest up to five recipes from a photo, a list, or both.** Status: Built.
- Acceptance: a search returns at most five recipes; with neither photo nor list, "Add a photo or list the food you have." is shown.
- Source: `components/pages/RecipeFinderPage.tsx`; `actions/find-recipes.ts`; `lib/prompts.ts`.

**RECIPES-FR-02: Each recipe shows what to use and what to buy.** Status: Built.
- Acceptance: the card shows "From your items", "To buy" (or "Nothing extra needed."), the time, the difficulty and "{n} to buy" or "Nothing to buy".
- Source: `components/results/RecipeResults.tsx`.

**RECIPES-FR-03: Editable item list and search again.** Status: Built.
- Acceptance: removing or adding an item and pressing "Search again with this list" runs a search with that list and no photo.
- Source: `RecipeResults.tsx` ("Check what I saw"); `RecipeFinderPage.tsx`.

**RECIPES-FR-04: Preferences applied to the search.** Status: Built.
- Acceptance: meal, maximum time, cooking skill, servings, diet and cuisine are passed to the model; "Random" cuisine asks the model to pick one that suits the food.
- Source: `actions/find-recipes.ts`.

**RECIPES-FR-05: Cook mode with steps and timer.** Status: Built.
- Acceptance: "Cook mode" shows "Step {n} of {total}" with Back, Next step and Finish; "Start timer" counts down and shows "Time is up" when done.
- Source: `components/cooking/CookMode.tsx`.

**RECIPES-FR-06: Screen stays on where the browser allows.** Status: Built (best effort).
- Acceptance: the page requests a screen wake lock when the browser supports it and requests it again when the page returns to view.
- Source: `CookMode.tsx`.

**RECIPES-FR-07: Food safety rules.** Status: Built.
- Acceptance: "Food safety rules" expands to the list, with a link to FoodSafety.gov and the note that local advice may differ.
- Source: `components/cooking/FoodSafetyRules.tsx`.

**RECIPES-FR-08: Save a cooked dish to the cookbook.** Status: Built.
- Acceptance: "I made it" → "Save to cookbook" saves the dish with its result and note; "Saved." is shown; the Activity log gets "Cooked a dish".
- Source: `components/cooking/MadeIt.tsx`; `cookbook/actions.ts` (`saveDishAction`); `cookbook/dish.ts`.

**RECIPES-FR-09: Cookbook limit of 60 dishes.** Status: Built.
- Acceptance: a save at 60 is refused with "Your cookbook holds 60 dishes. Delete one first."
- Source: `cookbook/dish.ts` (`MAX_DISHES`); `cookbook/actions.ts`.

**RECIPES-FR-10: Cookbook photo is checked and kept in the account, not sent to the model.** Status: Built.
- Acceptance: a photo that fails the thumbnail check is refused with "This photo cannot be used."; the photo is stored only with the dish.
- Source: `cookbook/dish.ts` (`dishSchema`); `MadeIt.tsx`.

**RECIPES-FR-11: Cookbook list view.** Status: Not built (no list screen found in the code read).
- Acceptance: a page or panel that lists saved dishes and allows deleting one. Not found in `features/tools/recipe-finder/`.
- Source: `cookbook/actions.ts` (`listDishesAction` has no caller in the code read).
- Note: the "I made it" note says "Delete the dish to remove it", so a delete control is implied but not found.

**RECIPES-FR-12: Draft and last result kept in the browser.** Status: Built.
- Acceptance: after a reload the text and preferences are restored and the last result shows; the photo is not restored.
- Source: `RecipeFinderPage.tsx` (`usePersistedState`).

## Non-functional

- **Privacy**: the photo and preferences go to the model for the search only; the search saves nothing. The cookbook is kept for the person and not sent to the model. Source: page notes; `actions/find-recipes.ts`; `cookbook/actions.ts`.
- **Food safety**: the rules are general guidance with a link to a named US source. Source: `FoodSafetyRules.tsx`.
- **Touch**: controls 44px on phones; step controls 56px in Cook mode. Source: `RecipeFinderPage.tsx`; `CookMode.tsx`.
- **Accessibility**: the timer has `role="timer"`; the finished timer is `role="alert"`; step text is a status line. Source: `CookMode.tsx`.

- **Data sent to the model**: the photo (if any), the typed items, meal type, maximum time, cooking skill, servings, diet and restrictions, and cuisine choice. The cookbook photo and notes are not sent to the model. Source: `actions/find-recipes.ts`; `cookbook/actions.ts`.
- **eu-compliance-review applies**: a home-kitchen photo and diet or allergy text are sent to a model; the cookbook photo is kept in the account. Controls: the form note, the AI-generated labels, the "Check what I saw" correction step, and the food-safety note. Evaluate the GDPR basis, retention of the cookbook photo, and AI transparency wording before release.

## Open questions

- Cookbook list and delete screen: not found (see RECIPES-FR-11). Confirm whether it is planned.
- Photos are not sent to the model again on "Search again"; confirm the model provider's retention is outside this code.
- Whether "Random" cuisine choice should be shown to the person as the model's pick was not checked.

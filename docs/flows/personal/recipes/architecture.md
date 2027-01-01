# Recipes (What Can I Cook?): architecture

Whole-app context: [../../../webui/architecture.md](../../../webui/architecture.md).

## Parts

- **Route page** `webui/src/app/(authenticated)/personal/recipe-finder/page.tsx` (server component): sets the title and renders the client page.
- **Page** `features/tools/recipe-finder/components/pages/RecipeFinderPage.tsx` (client): form, preferences, persisted draft and result, the search request, and the result area.
- **Results** `components/results/RecipeResults.tsx` (client): "Check what I saw" (editable item list, add, search again), the pantry summary, the recipe cards, and the per-recipe actions.
- **Cook mode** `components/cooking/CookMode.tsx` (client): full-screen steps, the step timer, a screen-wake request when the browser allows it.
- **I made it** `components/cooking/MadeIt.tsx` (client): result choice, note, optional photo (resized in the browser), save to cookbook.
- **Food safety rules** `components/cooking/FoodSafetyRules.tsx` (client): collapsed list of cooking and storage rules, with a link to an external food-safety source.
- **Food list rules** `lib/food-list.ts` (pure): the list of items the person edits.
- **Markdown** `lib/markdown.ts` and the shared result actions: copy, download, regenerate.
- **Prompts and schema** `lib/prompts.ts`: instructions, the schema, and rules (no guessing, basic spices not listed as missing).
- **Types** `types/index.ts`: the recipe and result schemas.
- **Search action** `actions/find-recipes.ts` (`"use server"`): `findRecipesAction(file, itemsText, preferences)`.
- **Cookbook rules** `cookbook/dish.ts` (pure): the result choices, the dish schema, the dish limit (60), the photo size limit, and the first cooking time found in a step.
- **Cookbook actions** `cookbook/actions.ts` (`"use server"`): list, save and delete dishes; writes an activity entry.
- **Shared**: `features/activity-log/lib/store.ts`, `features/practice/visual-feedback/lib/image-check.ts` (photo check for the cookbook), `features/identity/lib/auth-guard.ts` (via `validateIdentity`), `lib/random-choice` (the "Random" cuisine value).

## Server and browser split

- The draft and the last result are browser-only (local storage).
- The search runs on the server and saves nothing.
- Cook mode runs entirely in the browser; its timers and steps are not stored.
- Saving a dish runs on the server under the signed-in identity. The photo, if any, is resized in the browser to a small JPEG and sent with the dish; it is checked on the server with an image check before it is kept.

## Request path

Search:

```text
Person presses "Find Recipes" (or "Search again with this list")
  → RecipeFinderPage → prepareImageForUpload (if a photo; not sent again on "Search again")
  → findRecipesAction(file, items_text, preferences)
     → needs a photo or items; items ≤ 2,000 characters; photo image ≤ 10 MB
     → getLlmForCurrentUser() → model client for the person's profile
     → runStructured(instructions, sections: items, meal, max time, skill, servings, diet, cuisine, image, recipeFinderSchema, forced tool call "report_recipes", temperature 0.4)
     → adds restrictions_used (the diet text)
  → page stores the result in local storage and shows it
```

Save a dish:

```text
"Save to cookbook" in I made it → saveDishAction(input)
  → validateIdentity() → dishSchema check (name, time, steps, result, note, photo)
  → updateUserData under lock (list of up to 60 dishes, newest first)
  → recordActivity("tools:dish:<id>", "Cooked a dish")
```

## Connections to other apps

- **Activity log**: a saved dish writes "Cooked a dish" (Life and work). See [../activity-log/README.md](../activity-log/README.md).
- **Practice exercise**: the link "Cooking practice with feedback" goes to `/gym/x/studio-making-cooking`, a Create studio exercise.
- **Nutrition checker** and **Ingredients checker**: separate tools with their own storage.
- **Image check**: the cookbook photo uses the same thumbnail check as the Visual Feedback practice (`features/practice/visual-feedback/`).

## AI and external calls

- **What runs on the server**: the search (`findRecipesAction`), temperature 0.4 (more variety than the checkers).
- **What user data is sent to the model**: the photo (if any), the typed items, the meal type, the maximum time, the cooking skill, the servings, the diet and restrictions, and the cuisine choice ("Random" lets the model pick one that suits the food).
- **What comes back**: detected items, a pantry summary, up to five recipes (name, why it fits, items used, missing items, steps, time, difficulty, tips) and a summary. It is checked against the schema.
- **What the person sees on failure**: the error under the form. The previous result stays.
- **Label on output**: "AI-generated. Your typed food list, photo, and preferences are sent to an AI model. This app does not store the photo." and the list note "AI-generated. Sends this list and your preferences to an AI model.".
- **External link**: the food-safety rules link to FoodSafety.gov (US figures) and say the person's own country's agency may give different advice. This is a link out; no data is sent with it.
- **eu-compliance-review applies**: the photo of a home kitchen and diet or allergy information are sent to a model; the cookbook photo is stored in the person's account and is not sent to the model. The labels, the "Check what I saw" step, and the food-safety note are the controls; see [requirements.md](requirements.md).

## Failure handling

- Photo problems: "Could not read this photo." and a scroll to the photo message.
- Search failure: the error message under the form; the draft and result stay.
- Cookbook full: "Your cookbook holds 60 dishes. Delete one first."
- Cookbook save failure: "Could not save. Your text is kept. Try again."
- Cookbook photo not usable: "This photo cannot be used." (from the schema).

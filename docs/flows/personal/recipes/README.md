# Recipes (What Can I Cook?)

## Summary

"What Can I Cook?" takes a photo of the fridge, pantry or counter, or a typed list of food at home, and suggests up to five recipes that use mostly what the person has. Each recipe lists what to use, what to buy, steps, time, difficulty and tips. A recipe can be opened in **Cook mode**, which shows one step at a time with timers and a screen-wake request, and a dish can be saved to a personal cookbook after cooking. The answer is AI-generated.

Terms used in this folder:

- **Items**: the food the person has, from the photo and the typed list.
- **To buy**: the ingredients a recipe needs that are not in the items (and not basic dried spices).
- **Cook mode**: a full-screen step-by-step view for one recipe.
- **Cookbook**: the saved dishes from "I made it" (result, note, optional photo).

## Where it is reached

- Navigation board: Personal category, **Recipes** (`/personal/recipe-finder`). The Personal category is listed in the Dashboard Overview only.
- Page title: "What Can I Cook? | Tools". On-page heading: "What Can I Cook?".
- Old addresses (permanent redirects in `webui/next.config`): `/tools/recipe-finder` and `/wellbeing/recipe-finder`, both to `/personal/recipe-finder`.
- Link from the page to "Cooking practice with feedback" (`/gym/x/studio-making-cooking`), a practice exercise in another area.

## Sub-apps, tabs, and modes

No tabs. Sections and modes on one page:

- **Form** (shares the parent's data): photo, typed list (with "Fill in an example list"), "Allergies or diet (optional)", and "Preferences" (collapsed: Meal, Maximum time, Cooking skill, Servings, Cuisine).
- **Check what I saw** (shares the parent's data): the detected items as removable tags, an "Add" button for a missed item, and a short pantry summary; "Search again with this list" runs the search with the corrected list, without the photo.
- **Recipes**: up to five recipes, each collapsed; the first is open.
- **Cook mode** (inside each recipe): full-screen steps, timer, and food safety rules.
- **I made it** (inside each recipe): saves the dish to the cookbook.
- **Food safety rules** (inside Cook mode): a collapsed list of cooking temperatures and storage rules.

## Access

- Sign-in is required to open the page.
- The search calls `findRecipesAction`, a server action that uses the signed-in person's model profile through `getLlmForCurrentUser()`.
- Saving a dish to the cookbook is a server action that uses the signed-in identity.

## Exits and outcomes

- Copy, download and regenerate for the whole result (file name `what-can-i-cook`).
- **Cooking practice with feedback** link to `/gym/x/studio-making-cooking`.
- Saving a dish adds an activity entry ("Cooked a dish", Life and work area) to the Activity log.

## Open questions

- The cookbook's list view was not found: the only code that reads saved dishes (`listDishesAction`) has no caller. The "I made it" note says "Delete the dish to remove it", but no delete control was found on any page read. Confirm before documenting a cookbook screen.
- The "Search again" and "Regenerate" flows were read from code only.
- Layout at phone and desktop widths was read from classes only.

## Index

- [architecture.md](architecture.md): parts, server and browser split, model call, cookbook storage, connections.
- [flow.md](flow.md): steps and page specification, including Cook mode and I made it.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): browser-stored draft and result, and the cookbook record.
- [requirements.md](requirements.md): numbered requirements with status and source.

Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md). Related: [../nutrition/README.md](../nutrition/README.md), [../ingredients/README.md](../ingredients/README.md), [../activity-log/README.md](../activity-log/README.md).

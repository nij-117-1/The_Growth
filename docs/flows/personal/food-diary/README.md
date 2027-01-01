# Food diary

## Summary

The Food diary lets a person log what they eat and the supplements they take, then see calories, macronutrients, vitamins and minerals for the day and for the week. A meal can be estimated from a photo or typed text by an AI model; the person always checks the numbers before saving. Supplements go on a shelf and count toward every day.

Terms used in this folder:

- **Meal**: one logged eating occasion on one day, with calories, macronutrients and micronutrients.
- **Supplement shelf**: the list of supplements. Each one counts toward every day, with one daily dose.
- **Daily value (DV)**: the reference amount for one day for an adult, as a percentage. Shown as "% of the daily value".
- **Low so far**: a nutrient below 50% of its daily value for the day.
- **Basis**: where the numbers came from: "Read from the label", "Estimated from typical values", or "Label and typical values".
- **Consent notice**: a one-time agreement, stored on the diary, that must be accepted before any food is added.

## Where it is reached

- Navigation board: Personal category, **Food Diary** (`/personal/food-diary`). The Personal category is listed in the Dashboard Overview only.
- Page title: "Food Diary | Tools" (metadata in `app/(authenticated)/personal/food-diary/page.tsx`).
- Old addresses (permanent redirects in `webui/next.config`): `/tools/food-diary` and `/wellbeing/food-diary`, both to `/personal/food-diary`.

## Sub-apps, tabs, and modes

This app has no tabs. It has sections on one page and one dialog:

- **Day summary** (shares the parent's data): calories for the day, a daily calorie target (optional), and macronutrient totals.
- **Meals** (shares the parent's data): meals for the day, a list of recent meals to log again, and add, edit and delete.
- **Vitamins and minerals** (shares the parent's data): nutrients still low so far, and a list of all nutrients.
- **Supplement shelf** (shares the parent's data): add, edit and remove supplements.
- **Your week** (shares the parent's data): short notes on the last 7 days, after three logged days.
- **Last 7 days** chart (shares the parent's data): calories per day with the target.
- **Add meal / Edit meal / Add a supplement / Edit supplement** (one dialog, two steps: input, then review).
- **Delete all food diary data** (inside "Your data" at the bottom).

## Access

- Sign-in is required. Every server action calls `validateIdentity()`; the browser never sends a username.
- Before any food is added, the person must accept the notice. The server checks the stored consent on each save and estimate; without it the save is refused with "Please agree to the food diary notice before you add food."

## Exits and outcomes

- Saving a meal or supplement updates the diary on screen and writes one "Food diary day" line to the Activity log for that day.
- Deleting all data empties the diary, clears the consent and removes the Activity log lines for the days that had meals.
- The Nutrition checker (`/personal/nutrition`) and the Ingredients checker (`/personal/ingredients`) are separate apps that do not write to the diary.

## Open questions

- Photos are said not to be stored. The code sends the photo to the model and does not save it. Whether the model provider keeps it is outside this code.
- The diary's text says "Your photos are not stored." Checked by reading the save path only.
- Layout at phone and desktop widths was read from classes only; not run in a browser.
- The `label` and `manual` values of the meal source are allowed by the schema but the dialog sets only `photo` or `text`. No path was found that sets them.

## Index

- [architecture.md](architecture.md): parts, server and browser split, the AI call, connections.
- [flow.md](flow.md): consent, the day page, the meal dialog steps, and page specs.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the diary record, its fields and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and source.

Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md). Related: [../nutrition/README.md](../nutrition/README.md), [../ingredients/README.md](../ingredients/README.md), [../activity-log/README.md](../activity-log/README.md).

# Nutrition checker (Vitamin & Nutrition Checker)

## Summary

The Vitamin & Nutrition Checker takes a label photo, a meal photo, or a typed list of foods, and returns a breakdown of calories, macronutrients, vitamins and minerals, with percentages of the daily value, plus gaps for a stated goal, allergens, cautions and a 1 to 5 health score. The answer is an AI estimate unless the numbers were read from a printed label. Nothing is saved on the server; the last result and recent checks stay in this browser.

Terms used in this folder:

- **Daily value (DV)**: the adult reference amount for one day, shown as a percentage.
- **Basis**: "Read from the label" (printed values), "Estimated from typical values", or both ("mixed").
- **Health score**: a whole number from 1 to 5. Its meaning is shown beside the number (see the scale below).
- **Check**: one run of the form and its saved result in the browser history.

## Where it is reached

- Navigation board: Personal category, **Nutrition** (`/personal/nutrition`). The Personal category is listed in the Dashboard Overview only.
- Page title: "Vitamin & Nutrition Checker | Tools" (metadata). Heading on the page: "Vitamin & Nutrition Checker".
- Old addresses (permanent redirects in `webui/next.config`): `/tools/nutrition` and `/wellbeing/nutrition`, both to `/personal/nutrition`.

## Sub-apps, tabs, and modes

No tabs. Sections on one page:

- **Form** (shares the parent's data): photo, food text, "Quantity and goal" (optional, collapsed), examples and the submit button.
- **Result**: "At a glance" and the full breakdown, with copy, download and regenerate actions.
- **Recent checks** (shares the parent's data, stored in this browser): up to 8 checks, open one to read it again, clear with two taps.

## Access

- Sign-in is required to open the page (the whole authenticated area is behind sign-in).
- The check itself calls `analyzeNutritionAction`, a server action, which does not take a username. It uses the signed-in person's model profile through `getLlmForCurrentUser()`; the check therefore needs the person to have a model configured (or an admin shared key).
- The browser-side history is not signed in to the server; it is tied to the device and browser.

## Exits and outcomes

- **Copy**, **Download** (file name `nutrition-check`, Markdown) and **Regenerate** (runs the check again with the current form).
- Links to the Food diary are not present on this page.
- The Ingredients checker is a separate page; it is not linked from here in the code read.

## Open questions

- Whether "Regenerate" is disabled after an earlier result was reopened: the code hides it when the result came from history (`reopened`). Confirmed by reading only.
- Photos are said not to be kept; the code does not store them. The model provider's own handling is outside this code.
- Layout on phones and desktop was checked by reading classes only.

## Index

- [architecture.md](architecture.md): parts, server and browser split, model call, connections.
- [flow.md](flow.md): steps and page specification.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): browser-stored draft, result and history, and the model's result shape.
- [requirements.md](requirements.md): numbered requirements with status and source.

Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md). Related: [../food-diary/README.md](../food-diary/README.md), [../ingredients/README.md](../ingredients/README.md).

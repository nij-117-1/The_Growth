# Food diary: data

## Stored records

**1. The food diary document**
- Name: food diary.
- Storage: user-data namespace `food.diary` (file `food.diary.json` in the user's folder under the app data folder).
- Owner key: the signed-in username from `validateIdentity()`.
- Write frequency: each save, edit, delete, target change, consent, or delete-all. Read each time the page loads.
- Limits: at most 5,000 meals and 50 supplements.

Top-level fields:

- **version** (number, must be 1): the file version.
- **consentAt** (text or empty, ISO time): when the person accepted the notice. Empty until they do.
- **calorieTarget** (whole number 500 to 10,000, or empty): optional daily calorie target.
- **meals** (list): see below.
- **supplements** (list): see below.

Each meal:

- **id** (text, 1 to 64 characters): generated on the server.
- **day** (text, `YYYY-MM-DD`): the day the meal belongs to (device day, checked against the server day).
- **time** (text, `HH:MM`): device local time when saved or edited.
- **name** (text, 1 to 120 characters): the short name of the meal, from the estimate or typed by the person.
- **source** (one of `photo`, `text`, `label`, `manual`): `photo` when a photo was sent, `text` otherwise. The dialog sets only the first two.
- **basis** (one of `label`, `estimate`, `mixed`): where the numbers came from. Shown as "From label" (label) or "AI estimate" (estimate and mixed).
- **portion_assumed** (text, up to 200 characters): the amount the numbers are for.
- **confidence** (one of `low`, `medium`, `high`): the model's confidence. Kept with the meal; the list does not display it.
- **notes** (list of up to 8 texts, up to 200 characters each): short points, such as assumptions.
- **micronutrients** (list of up to 30): each with **name** (1 to 60 characters), **amount** (0 to 100,000), **unit** (up to 12 characters), and **percent_dv** (0 to 2,000, or empty when there is no reference value).
- **edited** (true or false): true when the person changed a number after the estimate.
- **createdAt** (text, ISO time): set on the server when first saved; kept on edit.
- **calories_kcal** (0 to 5,000), **protein_g** (0 to 500), **carbs_g** (0 to 800), **fat_g** (0 to 400), **fibre_g** (0 to 200), **sodium_mg** (0 to 20,000).

Each supplement:

- **id** (text, 1 to 64 characters), **name** (1 to 120 characters), **basis**, **portion_assumed** (up to 200), **notes** (up to 8), **micronutrients** (up to 30, as above), **createdAt** (ISO time).
- A supplement has no day and no calories; it counts toward every day.

Who sets each field: the person (name, portion, numbers when edited, target, consent); the model (the estimate values, before the person checks them); the server (id, time stamps and the day check).

## Example

Example (made-up values):

```text
food.diary record (one meal, one supplement)
  version: 1
  consentAt: "2026-12-20T18:02:11.000Z"
  calorieTarget: 2000
  meals:
    - id: "3f1c9a7e-0d2b-4c11-9e8a-7b6d5c4e3f21"
      day: "2026-12-30"
      time: "08:15"
      name: "Oats with banana and milk"
      source: "text"
      basis: "estimate"
      portion_assumed: "1 cup cooked oats, 1 banana, 200 ml milk"
      confidence: "medium"
      calories_kcal: 380 (protein_g 14, carbs_g 64, fat_g 8, fibre_g 7, sodium_mg 90)
      micronutrients: [ { name: "Calcium", amount: 280, unit: "mg", percent_dv: 22 } ]
      edited: false
  supplements:
    - id: "9b2e4d10-6f3a-4e8b-8c51-2a7f0e9d6b13"
      name: "Example multivitamin"
      basis: "label"
      portion_assumed: "1 tablet"
```

## Lifecycle

- **Created**: the diary is created empty on first read. A meal or supplement is added when saved.
- **Changed**: a meal is replaced when edited (its `createdAt` is kept, its `edited` may become true). Supplements are replaced when edited.
- **Deleted**: a meal or supplement is removed when deleted (two taps). **Delete all food diary data** empties the whole file, clears consent and the target, and removes the Activity log lines for the days that had meals.
- **Exported**: no export control was found in the files read for this page.
- **Old records**: not pruned. The limits stop new adds when reached ("The diary is full.").
- **Damaged file**: the file is never overwritten; the page shows "Your food diary could not be read. Nothing was changed."

## Links to other apps' data

- Writes "Food diary day" lines into the [Activity log](../activity-log/data.md) (key `food-day:<day>`, source Tools, area Body and safety, proof self).
- Reads the age setting from the body record (`features/body/`) for the low-target rule. See [../body-basics/README.md](../body-basics/README.md).
- Does not read or write the [Nutrition checker](../nutrition/data.md) or the [Ingredients checker](../ingredients/data.md), which keep their own browser-side history.

# Recipes (What Can I Cook?): data

Two kinds of data: browser-only values (draft and last result), and the cookbook, which is stored on the server for the signed-in person.

## Stored records

**1. Draft (browser only)**
- Storage: local storage, key `tools.recipe_finder.v1.draft`.
- Fields: **items_text** (text), **meal**, **max_time**, **skill**, **servings**, **diet**, **cuisine**. Defaults: meal "Any meal", max time "No limit", skill "Everyday cook". The photo is not stored.

**2. Last result (browser only)**
- Storage: local storage, key `tools.recipe_finder.v1.result`.
- Fields: the result object below. The search saves nothing on the server.

Result object (the model returns the first four; the page adds the fifth):
- **detected_items** (list of text): food items read from the photo or list.
- **pantry_summary** (text): a short summary of what is at home.
- **recipes** (list of up to five recipes), each with: **name** (text), **why_it_fits** (text), **uses_from_your_items** (list of text), **missing_items** (list of text, what to buy), **steps** (list of text), **total_time** (text), **difficulty** (`easy`, `medium` or `hard`), **tips** (text).
- **summary** (text): at most two short sentences.
- **restrictions_used** (text, optional): the diet text the person typed for this search (added by the action; older results lack it).

**3. Cookbook (server)**
- Name: cookbook dishes.
- Storage: user-data namespace `cookbook` (file `cookbook.json` in the user's folder under the app data folder).
- Owner key: the signed-in username.
- Write frequency: each "Save to cookbook".
- Limit: 60 dishes, newest first.
- Fields of one dish:
  - **id** (text): generated on the server (random UUID).
  - **day** (text, `YYYY-MM-DD`): the day saved, set on the server.
  - **name** (text, 1 to 150 characters): the recipe name.
  - **total_time** (text, up to 60 characters).
  - **steps** (list of up to 40 texts, each up to 1,000 characters).
  - **result** (one of `great`, `ok`, `again`): shown as "Turned out well", "Fine, can improve", "Did not work yet".
  - **note** (text, up to 1,000 characters; may be empty).
  - **photo** (text): empty, or a small JPEG data address up to 200,000 characters that passes the thumbnail check. Stored in the account; not sent to the model.

Who sets each field: the person (result, note, photo); the recipe (name, time, steps, from the model output when saved); the server (id and day).

## Example

Example (made-up values):

```text
cookbook dish
  id:        "7d0c2b4e-9a1f-4c3b-8e2d-5f6a7b8c9d01"
  day:       "2026-12-29"
  name:      "Spinach and feta omelette"
  total_time: "10 minutes"
  steps:     ["Whisk two eggs with salt.", "Cook spinach for 2 minutes.", "Add eggs and feta, fold and serve."]
  result:    "great"
  note:      "Less salt next time."
  photo:     ""
```

## Lifecycle

- **Created**: the draft on typing; the last result after each search; a dish when saved from I made it.
- **Changed**: the draft and result are replaced by new values; dishes are not edited in the code read.
- **Deleted**: the draft and result stay until changed or the browser data is cleared. A dish can be removed by the delete action in `cookbook/actions.ts`, but no control that calls it was found.
- **Exported**: copy and download of the search result (Markdown, file name `what-can-i-cook`). Dishes are not exported.
- **Old records**: the cookbook holds 60 dishes; a full cookbook refuses a new save.

## Links to other apps' data

- Writes "Cooked a dish" to the [Activity log](../activity-log/data.md) (key `tools:dish:<id>`, source Tools, area Life and work, proof self).
- Does not read or write the [Nutrition checker](../nutrition/data.md), the [Ingredients checker](../ingredients/data.md) or the [Food diary](../food-diary/data.md).

# Nutrition checker: data

This app keeps its data in the browser. It writes no record to the server. The server call returns a result that is kept only in the browser's local storage.

## Stored records (browser only)

**1. Draft**
- Name: the form draft.
- Storage: browser local storage, key `tools.nutrition.v1.draft`.
- Owner key: none; the key belongs to the browser and device.
- Write frequency: as the person types (debounced), so the form survives a reload.
- Fields: **food_text** (text), **quantity** (text), **goal** (text). The photo is not stored.

**2. Last result**
- Name: the last check result.
- Storage: local storage, key `tools.nutrition.v1.result`.
- Write frequency: after each successful check, and when an older check is opened.
- Fields: the result object described in section 3.

**3. Recent checks (history)**
- Name: recent check list.
- Storage: local storage, key `tools.nutrition.v1.history`.
- Limit: 8 checks, newest first. A check with the same id replaces the older copy.
- Fields of one entry:
  - **id** (text): generated in the browser (random UUID, or a fallback id).
  - **savedAt** (text, ISO time): when the check finished.
  - **label** (text, up to 60 characters): the items checked, joined with commas, cut with "…" when long; "Food check" when empty.
  - **score** (whole number 1 to 5): the health score.
  - **result**: the analysis object (below). Entries whose result does not match the schema are dropped on read.

**4. Analysis object (what the model returns, and what is stored in 2 and 3)**
- **items_checked** (list of text): the foods the model identified.
- **nutrients** (list): each with **name** (text), **category** (`macronutrient`, `vitamin`, `mineral` or `other`), **amount** (text), **percent_daily_value** (text, for example a percentage or "Not stated"), **status** (`low`, `adequate`, `high` or `unknown`).
- **vitamin_highlights** (list of text).
- **likely_gaps** (list of text).
- **cautions** (list of text).
- **summary** (text).
- **health_score** (whole number 1 to 5).
- **basis** (`label`, `estimate` or `mixed`), **portion_assumed** (text), **allergens** (list of text). Older saved results may lack basis, portion and allergens; they are optional in the types.

Who sets each field: the model (everything in section 4); the browser (ids, time, label, draft text).

## Example

Example (made-up values):

```text
recent check (one entry)
  id:       "c1e7a0d2-55aa-4f0e-9b1c-3d2e8f6a7b90"
  savedAt:  "2026-12-30T12:40:00.000Z"
  label:    "1 cup cooked oats, 1 banana, 200 ml milk"
  score:    4
  result:
    basis: "estimate"
    portion_assumed: "1 cup oats, 1 banana, 200 ml milk"
    items_checked: ["oats", "banana", "milk"]
    health_score: 4
    nutrients: [ { name: "Iron", category: "mineral", amount: "2 mg", percent_daily_value: "11%", status: "low" } ]
```

## Lifecycle

- **Created**: the draft on first typing; a result and a history entry after each successful check.
- **Changed**: the draft changes as the person types; the last result changes with each check; history changes with each check.
- **Deleted**: **Clear history** removes the history list (two taps). The last result and draft remain until the person changes them or clears the browser's data.
- **Exported**: **Copy** and **Download** produce Markdown text of one result (file name `nutrition-check`). Nothing else is exported.
- **Old records**: history keeps the last 8 entries; older ones are dropped when a new one is added.
- **Server copy**: none. The server does not keep a result, the photo, or the history.

## Links to other apps' data

- None. The Nutrition checker does not read or write the [Food diary](../food-diary/data.md) or the [Ingredients checker](../ingredients/data.md) data.

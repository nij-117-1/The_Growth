# Ingredients checker: data

This app keeps its data in the browser. It writes no record to the server.

## Stored records (browser only)

**1. Typed ingredients**
- Name: the typed list.
- Storage: browser local storage, key `tools.ingredients.v1.manual_text`.
- Default: the example is not stored; the box starts empty.
- Fields: one text value.

**2. Avoid list**
- Name: the person's avoid text.
- Storage: browser local storage, key `tools.ingredients.v1.avoid`.
- Fields: one text value (up to 500 characters when sent).

**3. Last result**
- Name: the last analysis.
- Storage: browser local storage, key `tools.ingredients.v1.result`.
- Written after each successful check. Nothing else is kept; there is no history list.
- Fields: the result object described below.

The photo is not stored in any key.

## The result object (what the model returns, plus what the page adds)

- **extracted_ingredients** (list of text): the ingredients read, in order.
- **health_level** (whole number 1 to 5): 1 = ultra-processed or harmful additives (avoid); 2 = high sugar, sodium or artificial preservatives; 3 = moderately processed but generally safe; 4 = whole foods with minimal processing; 5 = organic, pure, highly nutritious.
- **risk_factors** (list of text): concerning additives, allergens or high-sugar items.
- **allergens** (list of text, optional in older results): common allergens present or possibly present.
- **avoid_matches** (list of text, optional): matches for the avoid list, each with a few words of reason.
- **uncertainty** (text, optional): what could not be read or judged; empty when nothing was unclear.
- **summary_analysis** (text): why the level was given.
- **checked_for** (text, optional): the avoid text the person typed for this check, copied by the action.
- **file_path** (text): always sent as an empty value by the action. No reader was found.
- **status** (text, default "success"): always sent as "success" by the action.

Who sets each field: the model (everything except `checked_for`, `file_path` and `status`); the action (`checked_for`, `file_path`, `status`).

## Example

Example (made-up values):

```text
ingredients check result
  extracted_ingredients: ["wheat flour", "sugar", "palm oil", "whey powder (milk)", "soy lecithin"]
  health_level: 2
  risk_factors: ["added sugar", "palm oil"]
  allergens: ["milk", "soy", "wheat"]
  avoid_matches: ["whey powder (milk): contains milk"]
  uncertainty: ""
  summary_analysis: "Refined flour and added sugar with little fibre."
  checked_for: "milk, peanuts"
  file_path: ""
  status: "success"
```

## Lifecycle

- **Created**: the typed list and avoid text are saved as the person types (debounced); the last result is saved after each successful check.
- **Changed**: the last result is replaced by each new check; the typed text changes as the person types.
- **Deleted**: nothing in the page deletes these keys. They stay until changed or until the browser's data is cleared.
- **Exported**: **Copy** and **Download** produce Markdown text of the result (file name `ingredients-check`).
- **Server copy**: none.

## Links to other apps' data

- None. The Ingredients checker does not read or write the [Food diary](../food-diary/data.md) or the [Nutrition checker](../nutrition/data.md) data.

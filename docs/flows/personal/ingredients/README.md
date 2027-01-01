# Ingredients checker

## Summary

The Ingredients Checker reads a photo of a packaged food's ingredients list, or a typed list, and gives a health level from 1 to 5, the reasons, the allergens it can see, any matches with things the person wants to avoid, and what it could not read. The answer is produced by an AI model and labelled as such. Nothing is saved on the server; the text and the last result stay in this browser.

Terms used in this folder:

- **Health level**: a whole number from 1 to 5 with a fixed meaning (see the scale in the data and requirements files).
- **Allergen**: a common allergen named or implied by a listed ingredient, for example "whey (milk)".
- **Avoid list**: the person's own words for what to avoid (for example "peanuts, milk, gelatine"). Matches are shown first.
- **Not certain**: what the model could not read or judge (blurry, cut off, or vague items such as "natural flavours").

## Where it is reached

- Navigation board: Personal category, **Ingredients** (`/personal/ingredients`). The Personal category is listed in the Dashboard Overview only.
- Page title: "Ingredients Checker | Tools" (metadata). On-page heading: "Ingredients Checker".
- Old addresses (permanent redirects in `webui/next.config`): `/tools/ingredients` and `/wellbeing/ingredients`, both to `/personal/ingredients`.

## Sub-apps, tabs, and modes

No tabs and no sub-apps. Sections on one page:

- **Form** (shares the parent's data): ingredients photo, typed list, "Things you avoid (optional)", and the submit button.
- **Result**: a one-line answer (headline), the health level, the allergens, "Not certain", "Risk factors", "Why this score", and the list of ingredients read.
- **Result actions**: copy, download (`ingredients-check`) and regenerate.

## Access

- Sign-in is required to open the page.
- The check calls `checkIngredientsAction`, a server action that uses the signed-in person's model profile through `getLlmForCurrentUser()`. The person needs a model configured, or an admin shared key.
- The text and the last result are kept in the browser, not on the server.

## Exits and outcomes

- Copy, download, or regenerate the result.
- The page has no link to the Food diary or the Nutrition checker in the code read.

## Open questions

- The model's reply includes a field for the file path that is always sent empty by the action, and a status that is always "success". Both are kept for compatibility; no reader was found that uses them.
- Regenerate is offered only when there is a photo in this session or typed text; a photo does not survive a reload, so after a reload only typed text can be regenerated. Checked by reading the code.
- Layout at phone and desktop widths was read from classes only.

## Index

- [architecture.md](architecture.md): parts, server and browser split, model call, connections.
- [flow.md](flow.md): steps and page specification.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): browser-stored text and result, and the model's result shape.
- [requirements.md](requirements.md): numbered requirements with status and source.

Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md). Related: [../nutrition/README.md](../nutrition/README.md), [../food-diary/README.md](../food-diary/README.md).

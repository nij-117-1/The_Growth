# Ingredients checker: requirements

Status key: Built (in code and reachable), Partial, Not built, Unknown.

## Functional

**INGREDIENTS-FR-01: Read an ingredients photo or typed list.** Status: Built.
- Acceptance: a photo alone or text alone starts a check; with neither, "Add a photo or type the ingredients to analyze." is shown.
- Source: `components/pages/IngredientsPage.tsx`; `actions/check.ts`.

**INGREDIENTS-FR-02: Health level 1 to 5 with a description.** Status: Built.
- Acceptance: the chip shows the level and one of the five descriptions in the data file.
- Source: `components/results/IngredientsResult.tsx`; `types/index.ts`.

**INGREDIENTS-FR-03: One-line answer.** Status: Built.
- Acceptance: the headline follows the rules in `lib/headline.ts`: no ingredients read, matches, allergens, level 1 to 2, level 3, otherwise.
- Source: `lib/headline.ts`.

**INGREDIENTS-FR-04: Avoid list matches shown first.** Status: Built.
- Acceptance: with matches, the block "Found something you avoid ({text})" is shown at the top; without, "No match spotted for: {text}. This is not a guarantee. Read the label."
- Source: `IngredientsResult.tsx`; `lib/prompts.ts`.

**INGREDIENTS-FR-05: Allergens listed or "None spotted".** Status: Built.
- Acceptance: the "Allergens" section lists the model's allergens, or shows "None spotted. This does not mean there are none.".
- Source: `IngredientsResult.tsx`.

**INGREDIENTS-FR-06: "Not certain" section.** Status: Built.
- Acceptance: the uncertainty text is shown under "Not certain" when not empty.
- Source: `IngredientsResult.tsx`; `lib/prompts.ts` (`uncertainty`).

**INGREDIENTS-FR-07: The list of ingredients read, collapsed.** Status: Built.
- Acceptance: "Ingredients read ({n})" expands to the extracted list.
- Source: `IngredientsResult.tsx`.

**INGREDIENTS-FR-08: Example list fills the box.** Status: Built.
- Acceptance: "Use an example list" appears only while the text box is empty and fills "wheat flour, sugar, palm oil, whey powder, soy lecithin".
- Source: `IngredientsPage.tsx`.

**INGREDIENTS-FR-09: Copy, download and regenerate.** Status: Built.
- Acceptance: "Copy", "Download" (`ingredients-check`) and "Regenerate" (when a photo or text is present) are offered.
- Source: `IngredientsPage.tsx`; `features/learning/explainer/components/ResultActions.tsx`.

**INGREDIENTS-FR-10: Draft and last result kept in the browser.** Status: Built.
- Acceptance: after a reload the typed list, the avoid text and the last result are restored; the photo is not.
- Source: `IngredientsPage.tsx` (`usePersistedState`).

**INGREDIENTS-FR-11: No server record.** Status: Built.
- Acceptance: `checkIngredientsAction` saves nothing and the photo is not stored.
- Source: `actions/check.ts`.

**INGREDIENTS-FR-12: The model is told not to call a product safe.** Status: Built (in instructions).
- Acceptance: the instructions say "Never state that the product is safe." Not tested at run time.
- Source: `lib/prompts.ts` (`ingredientsInstructions`).

## Non-functional

- **Privacy**: the photo and text go to the model for the check only; results stay in the browser. Source: the page note; `actions/check.ts`.
- **Touch**: buttons and fields are 44px on phones. Source: `IngredientsPage.tsx`.
- **Accessibility**: errors are `role="alert"`; the ingredients list uses a native details element. Source: `IngredientsPage.tsx`; `IngredientsResult.tsx`.

- **Data sent to the model**: the photo of the ingredients list (if any), the typed ingredients, and the avoid list. Source: `actions/check.ts`.
- **eu-compliance-review applies**: allergy and diet information is sent to a model and can shape food decisions. Controls: the "Not certain" section, the "Read the label" wording, the never-safe instruction, and the form note. Evaluate the GDPR basis and AI transparency wording before release.

## Open questions

- The `file_path` and `status` fields are sent but unused. Confirm whether to remove them.
- Regenerate after a reload works only with typed text, since the photo is not kept. Intended? The code does not say.
- Whether the health-level scale matches the product's intended scale was not checked.

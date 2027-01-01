# Nutrition checker: requirements

Status key: Built (in code and reachable), Partial, Not built, Unknown.

## Functional

**NUTRITION-FR-01: Check a label photo, a meal photo, or typed foods.** Status: Built.
- Acceptance: a photo alone, or text alone, starts a check; neither gives "Add a photo or type the foods you want checked."
- Source: `components/pages/NutritionPage.tsx` (`runCheck`); `actions/analyze.ts`.

**NUTRITION-FR-02: Photo limits.** Status: Built.
- Acceptance: a non-image gives "File must be an image."; a photo over 10 MB gives "This photo is too large. Choose a photo under 10 MB."
- Source: `actions/analyze.ts`.

**NUTRITION-FR-03: Text limits.** Status: Built.
- Acceptance: text over 5,000 characters, or a quantity or goal over 200, gives "Shorten the text: 5,000 characters for foods, 200 for quantity and goal."
- Source: `actions/analyze.ts`.

**NUTRITION-FR-04: Result with basis and amounts.** Status: Built.
- Acceptance: the result shows "AI reading of your label" or "AI-generated estimate" and "Amounts are for: {portion}".
- Source: `components/results/NutritionResult.tsx`.

**NUTRITION-FR-05: Health score 1 to 5 with a description.** Status: Built.
- Acceptance: the score chip shows the number and the matching description from the scale.
- Source: `NutritionResult.tsx` (score table); `types/index.ts` (`health_score`).

**NUTRITION-FR-06: Gaps for the stated goal.** Status: Built.
- Acceptance: with a goal, "Top gaps for your goal" and "Likely gaps" are drawn from the model's output; without one the page says "No obvious gaps for this goal." when empty.
- Source: `NutritionResult.tsx`; `lib/prompts.ts`.

**NUTRITION-FR-07: Allergens and cautions shown.** Status: Built.
- Acceptance: "Allergens" shows the list or "None spotted. This does not mean there are none: check the packaging."; "Cautions" shows when present.
- Source: `NutritionResult.tsx`.

**NUTRITION-FR-08: Nutrient table with daily-value percentages.** Status: Built.
- Acceptance: the desktop table has columns "Nutrient", "Amount", "% Daily Value", "Status"; the phone list shows "% Daily Value: {value}".
- Source: `NutritionResult.tsx`.

**NUTRITION-FR-09: Recent checks kept in the browser, 8 at most.** Status: Built.
- Acceptance: after nine checks only the latest eight appear; "Kept in this browser only. The last 8 checks are kept." is shown.
- Source: `lib/history.ts` (`HISTORY_LIMIT`, `addCheck`); `NutritionHistory.tsx`.

**NUTRITION-FR-10: Clear history needs two taps.** Status: Built.
- Acceptance: "Clear history" shows "Confirm clear" and "Cancel"; the list is cleared only after "Confirm clear".
- Source: `NutritionHistory.tsx`.

**NUTRITION-FR-11: Copy, download and regenerate.** Status: Built.
- Acceptance: "Copy" puts the Markdown text on the clipboard ("Copied"); "Download" saves `nutrition-check` as Markdown; "Regenerate" runs the check again (not for history results).
- Source: `NutritionResult.tsx`; `features/learning/explainer/components/ResultActions.tsx`; `lib/to-markdown.ts`.

**NUTRITION-FR-12: Draft kept while typing.** Status: Built.
- Acceptance: after a reload, the food text, quantity and goal are restored; the photo is not.
- Source: `NutritionPage.tsx` (`usePersistedState`).

**NUTRITION-FR-13: No server record of results or photos.** Status: Built.
- Acceptance: `analyzeNutritionAction` writes nothing to the server and the photo is not saved.
- Source: `actions/analyze.ts`.

## Non-functional

- **Privacy**: results stay in the browser; the photo and text go to the model only for the check. Source: form note in `NutritionPage.tsx`; `actions/analyze.ts`.
- **Medical caution**: cautions say to check with a clinician for medical conditions. Source: `lib/prompts.ts`.
- **Touch**: buttons and fields 44px on phones. Source: `NutritionPage.tsx`; `NutritionResult.tsx`.
- **Screen readers**: copy status is a live region. Source: `features/learning/explainer/components/ResultActions.tsx`.

- **Data sent to the model**: the photo (if any), the typed foods or label text, the quantity, and the goal. Source: `actions/analyze.ts`.
- **eu-compliance-review applies**: health-related and diet data is sent to a model. Controls: the form note, the "AI reading" / "AI-generated estimate" labels, the cautions section, and Regenerate. Evaluate the GDPR basis and AI transparency wording before release.

## Open questions

- The photo is not restored after a reload (draft stores text only). Intended? The code does not say.
- Whether the model's "status" for a nutrient matches the printed label was not checked.
- Regenerate is not offered for history results; the reason is not stated in code.

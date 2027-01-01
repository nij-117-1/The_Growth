# Nutrition checker: flow

## Steps

1. The person opens `/personal/nutrition`. The page restores the saved draft (photo is not restored; text, quantity and goal are) and the last result.
2. The person adds a label or food photo (optional), types the foods or label text, or taps an example.
3. Optional: **Quantity and goal** (collapsed) holds the quantity and the goal.
4. The person presses **Check Nutrients**.
   - Branch: no photo and no text → "Add a photo or type the foods you want checked."
   - Branch: photo cannot be read → the photo error under the upload field.
   - While checking: the button reads "Checking nutrients…".
5. The result appears: score and "At a glance", then the full breakdown.
6. The person can copy, download, or regenerate the result. The check is added to the recent checks.
7. The person can open a recent check, or clear the recent checks (two taps).

Branch: model error → the error message under the form; the previous result stays on screen.

## Page 1: Vitamin & Nutrition Checker (`/personal/nutrition`)

**Identity**
- Route: `/personal/nutrition`. Source: `webui/src/app/(authenticated)/personal/nutrition/page.tsx`; page `features/tools/nutrition/components/pages/NutritionPage.tsx`.
- Route group removed from the URL. Server page with a client component.

**Purpose**
- Check the vitamins, minerals and macronutrients in a label, a meal photo, or a list of foods, and see what is lacking for a goal.

**Layout regions**
1. Header: icon, title and description (in the explainer shell).
2. Form column: photo, text, examples, "Quantity and goal", submit and note.
3. Result column: recent checks (above the result on desktop; below the form on phones), then the result or the empty state.

**On-screen text**

Header (`NutritionPage.tsx`):
- Title "Vitamin & Nutrition Checker". Description "See what a meal or packaged food gives you and what it lacks: nutrients, vitamins, and gaps for your goal."
- Busy label "Checking nutrients…".

Form:
- "Label or food photo (optional)"; hint "A nutrition facts label works best. PNG, JPG, or WEBP."
- "Or type the foods or label text"; placeholder "e.g. 1 cup cooked oats, 1 banana, 200 ml milk"; hint "List the foods, or paste the label text if the photo is unclear."
- "Try an example:" with buttons "Oats, banana and milk" and "Chicken and rice".
- Section "Quantity and goal": "Quantity or serving (optional)" (placeholder "e.g. 1 bowl, 100 g, two slices"); "Your goal (optional)" (placeholder "e.g. more iron, lower sodium, muscle building").
- Submit "Check Nutrients"; pending "Checking nutrients…".
- Note: "Your photo and text are sent to an AI model. The app does not keep the photo. Your text, your last result and recent checks stay in this browser."

Errors:
- "Add a photo or type the foods you want checked."
- "Shorten the text: 5,000 characters for foods, 200 for quantity and goal."
- "File must be an image." · "This photo is too large. Choose a photo under 10 MB." · "Could not read this photo."

Empty state:
- Title "No nutrient check yet". Text "Add a label photo or type the foods to see vitamins, minerals, and gaps. Try "1 cup cooked oats, 1 banana, 200 ml milk"."

Result (`NutritionResult.tsx`):
- Basis note: "AI reading of your label" or "AI-generated estimate". Text: "Values were read from the label and can be misread." (label), "Some values were read from a label, others are typical estimates." (mixed), or "Real amounts vary with recipe, brand, and portion." (estimate). Then "Amounts are for: {portion}".
- "At a glance" panel: score chip with the number and one of these descriptions:
  - 1: "Mostly ultra-processed or nutrient-poor"
  - 2: "High in sugar, sodium, or fat with little nutrition"
  - 3: "Mixed: some useful nutrients, some to limit"
  - 4: "Mostly whole foods with good nutrient density"
  - 5: "Nutrient-dense whole foods"
- "Top gaps for your goal" (empty: "No obvious gaps for this goal."). "Flagged as high" (empty: "Nothing flagged as high.").
- "Summary" (model text).
- "Allergens" (empty: "None spotted. This does not mean there are none: check the packaging.").
- "Cautions" (only when present).
- "Foods checked" (empty: "No foods were identified.").
- "Nutrients": groups "Macronutrients", "Vitamins", "Minerals", "Other". Phone list rows show "% Daily Value: {value}". Desktop table headers: "Nutrient", "Amount", "% Daily Value", "Status". Empty: "No nutrient values could be estimated."
- Statuses shown as: low, adequate, high, unknown (lower-case badges).
- "Vitamin highlights" (empty: "No standout vitamins or minerals."). "Likely gaps" (empty: "No obvious gaps for this goal.").
- Result toolbar (role "Result actions"): "Copy" (then "Copied"), "Download", "Regenerate". "Could not copy. Use Download instead." on a blocked clipboard.

Recent checks (`NutritionHistory.tsx`):
- Heading "Recent checks". The section is not drawn at all when there are no saved checks.
- "Clear history" → "Confirm clear" or "Cancel".
- Footer: "Kept in this browser only. The last 8 checks are kept."

**States**
- Empty: the empty state above.
- Loading: the button shows "Checking nutrients…" and the result area shows the busy label.
- Error: a message under the form; the draft is kept.
- Success: the result with the four actions; the check joins the recent list.

**Actions**
- **Check Nutrients** → starts a check (no confirmation; it uses the model).
- **Regenerate** → runs the check again with the current form (not offered for results opened from history).
- **Copy / Download** → no change to data.
- **Open a recent check** → shows that saved result.
- **Clear history** → two taps ("Confirm clear"); cannot be undone.
- "Try an example" buttons → fill the text field.

**Data on this page**: see [data.md](data.md).

## Branches summary

- Nothing to check → form error.
- Photo problem → photo error.
- Model error → message; result kept.
- Opened from history → Regenerate hidden.

# Ingredients checker: flow

## Steps

1. The person opens `/personal/ingredients`. The page restores the typed list, the avoid text and the last result.
2. The person adds a photo of the ingredients list (optional), types or pastes the list, or presses **Use an example list** (shown while the text box is empty).
3. Optional: "Things you avoid (optional)".
4. The person presses **Analyze Ingredients**.
   - Branch: no photo and no text → "Add a photo or type the ingredients to analyze."
   - Branch: photo cannot be read → an error under the photo field.
   - While checking: the button reads "Reading label…" and the result area reads "Reading the list, then scoring it…".
5. The result shows the headline, the score, and the details. "Found something you avoid" appears first when there are matches.
6. The person can copy, download or regenerate the result.

Branch: model error → the error message under the form; the previous result stays.

## Page 1: Ingredients Checker (`/personal/ingredients`)

**Identity**
- Route: `/personal/ingredients`. Source: `webui/src/app/(authenticated)/personal/ingredients/page.tsx`; page `features/tools/ingredients/components/pages/IngredientsPage.tsx`.
- Route group removed from the URL. Server page with a client component.

**Purpose**
- Show what is in a packaged food, the health level with reasons, and the allergens to watch.

**Layout regions**
1. Header: icon, title and description.
2. Form column: photo, typed list (with the example button), avoid field, submit and note.
3. Result column: the result or the empty state, with result actions.

**On-screen text**

Header (`IngredientsPage.tsx`):
- Title "Ingredients Checker". Description "Know what is in a packaged food before you buy or eat it: a 1–5 score, the reasons, and allergens to watch."
- Busy label "Reading the list, then scoring it…".

Form:
- "Ingredients photo (optional)"; hint "PNG, JPG, or WEBP. Large photos are resized automatically before upload."
- "Or type the ingredients"; placeholder "e.g. water, sugar, citric acid"; hint "Type or paste the ingredient list. Use it alone or with a photo."
- Example button (shown while the text box is empty): "Use an example list", which fills "wheat flour, sugar, palm oil, whey powder, soy lecithin".
- "Things you avoid (optional)"; placeholder "e.g. peanuts, milk, gelatine"; hint "Allergies or diet. Matches are shown first."
- Submit "Analyze Ingredients"; pending "Reading label…".
- Note: "Your photo and text are sent to an AI model. The app does not keep the photo; your text and last result are saved as a draft."

Errors:
- "Add a photo or type the ingredients to analyze."
- "Shorten the text: 5,000 characters for ingredients, 500 for things to avoid."
- "File must be an image." · "This photo is too large. Choose a photo under 10 MB." · "Could not read this photo."

Empty state:
- Title "No analysis yet". Description "Add a photo or paste the list. Try: wheat flour, sugar, palm oil, whey powder, soy lecithin."

Result (`IngredientsResult.tsx`):
- Headline (one line, from `headline.ts`):
  - No ingredients read: "Could not read the ingredients, so there is no answer yet."
  - Matches found: "Contains {n} thing(s) you avoid." ("thing" or "things").
  - Allergens found: "Lists {n} allergen(s). Read the label before you eat it." ("allergen" or "allergens").
  - Level 1 or 2: "Lower health level ({n} / 5): see the reasons below."
  - Level 3: "Moderately processed. See the reasons below."
  - Otherwise: "Few concerns found on this label."
- Level chip with the level and its description:
  - 1: "Ultra-processed / harmful additives (avoid)"
  - 2: "High sugar/sodium or artificial preservatives"
  - 3: "Moderately processed but generally safe"
  - 4: "Whole foods with minimal processing"
  - 5: "Organic / pure / highly nutritious (excellent)"
- Avoid block (only when the avoid text was given): heading "Found something you avoid ({avoid text})" when there are matches; otherwise the text "No match spotted for: {avoid text}. This is not a guarantee. Read the label."
- "Allergens" (empty: "None spotted. This does not mean there are none.").
- "Not certain" (model's uncertainty text).
- "Risk factors" (bullets).
- "Why this score" (the model's summary).
- "Ingredients read ({n})" (collapsed list).
- Result toolbar: "Copy", "Download" (`ingredients-check`), "Regenerate" (when a photo or text is present).

**States**
- Empty: "No analysis yet" with the example text.
- Loading: button "Reading label…" and the result area "Reading the list, then scoring it…".
- Error: a message under the form; the form text is kept.
- Success: the headline, level and details; next actions: copy, download, regenerate.

**Actions**
- **Analyze Ingredients** → starts a check (uses the model; no confirmation).
- **Use an example list** → fills the text box (reversible by editing).
- **Regenerate** → runs the check again with the current form.
- **Copy / Download** → no change to data.

**Data on this page**: see [data.md](data.md).

## Branches summary

- Empty input → form error.
- Photo problem → photo error.
- No ingredients read → "Could not read the ingredients, so there is no answer yet."
- Avoid matches → the avoid block comes first.
- Model error → message; result kept.

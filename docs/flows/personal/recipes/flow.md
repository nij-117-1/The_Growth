# Recipes (What Can I Cook?): flow

## Steps

1. The person opens `/personal/recipe-finder`. The page restores the draft (text, preferences) and the last result; the photo is not restored.
2. The person adds a photo of the food (optional), types the food list, or presses **Fill in an example list**.
3. Optional: "Allergies or diet (optional)" and the "Preferences" section (Meal, Maximum time, Cooking skill, Servings, Cuisine).
4. The person presses **Find Recipes**.
   - Branch: no photo and no list → "Add a photo or list the food you have."
   - Branch: list too long → "Shorten the food list to 2,000 characters or fewer."
   - Branch: photo problem → error at the photo field.
   - While searching: the button reads "Finding recipes…".
5. The result shows **Check what I saw** (detected items), the pantry summary, and up to five recipes. The first recipe is open.
6. The person may correct the items (remove a tag, add a missed item with **Add**) and press **Search again with this list** (the photo is not sent again).
7. For a recipe: open it to read the steps and tips, open **Cook mode**, or press **I made it**.
   - **Cook mode**: steps one at a time (**Next step**, **Back**, **Finish**), an optional timer (**Start timer**, **Stop timer**, **Clear**), and **Food safety rules**.
   - **I made it**: choose a result, add a note and an optional photo, then **Save to cookbook**. Shows "Saved." on success.
8. The person may copy, download or regenerate the whole result.

Branch: model error → error under the form; the previous result stays.

## Page 1: What Can I Cook? (`/personal/recipe-finder`)

**Identity**
- Route: `/personal/recipe-finder`. Source: `webui/src/app/(authenticated)/personal/recipe-finder/page.tsx`; page `features/tools/recipe-finder/components/pages/RecipeFinderPage.tsx`.
- Route group removed from the URL. Server page with a client component.

**Purpose**
- Suggest recipes that use what the person already has, and show what they would still need to buy.

**Layout regions**
1. Header: icon, title, description.
2. Form column: photo, list, allergies or diet, preferences, submit, note, cooking practice link.
3. Result column: "Check what I saw", recipes, or the empty state.

**On-screen text**

Header (`RecipeFinderPage.tsx`):
- Title "What Can I Cook?". Description "Decide what to eat with what is already at home, and see the little you would still need to buy."
- Busy label "Reading your food and finding recipes…".

Form:
- "Photo of your food (optional)"; hint "A fridge, pantry, or counter photo. PNG, JPG, or WEBP."
- "Or list the food you have"; placeholder "e.g. eggs, spinach, rice, tomatoes, garlic, feta"; hint "Add anything the photo misses, or type the whole list."
- Button "Fill in an example list" (shown while the list and photo are empty).
- "Allergies or diet (optional)"; placeholder "e.g. vegetarian, gluten-free, no nuts".
- Section "Preferences" (collapsed). Fields: "Meal" (options "Any meal", "Breakfast", "Lunch", "Dinner", "Snack", "Dessert"); "Maximum time" (options "No limit", "Up to 15 minutes", "Up to 30 minutes", "Up to 45 minutes", "Up to 60 minutes"); "Cooking skill" (options "Beginner", "Everyday cook", "Confident cook"); "Servings".
- "Cuisine" (select): "Random", "Italian", "Mexican", "Indian", "Chinese", "Japanese", "Thai", "Mediterranean", "Middle Eastern", "Other / Custom". Note "Random picks a cuisine that suits your food." Custom field label "Custom cuisine", placeholder "e.g. comfort food".
- Submit "Find Recipes"; pending "Finding recipes…".
- Practice link: "Cooking practice with feedback".
- Note: "AI-generated. Your typed food list, photo, and preferences are sent to an AI model. This app does not store the photo."

Errors:
- "Add a photo or list the food you have." · "Shorten the food list to 2,000 characters or fewer." · "File must be an image." · "This photo is too large. Choose a photo under 10 MB." · "Could not read this photo."

Empty state:
- Title "No recipes yet". Description "Add a photo or list your food to see what you can cook. For example: eggs, spinach, rice, feta."

Check what I saw (`RecipeResults.tsx`):
- Heading "Check what I saw". Text "Remove anything wrong and add what I missed, then search again. The photo is not sent again; only this list is."
- Empty list: "No items left. Add what you have." Add field label and placeholder "e.g. lemon". Button "Add".
- Button "Search again with this list". Note "AI-generated. Sends this list and your preferences to an AI model."

Recipe card (`RecipeResults.tsx`):
- Badges: the total time; the difficulty ("easy", "medium", "hard" in lower case); "{n} to buy" or "Nothing to buy".
- Sections: "From your items" (empty: "None listed."), "To buy" (empty: "Nothing extra needed."), "Steps", "Tips".
- Buttons: "Cook mode" and "I made it".

Cook mode (`CookMode.tsx`):
- Button "Cook mode". Dialog note "The screen stays on where your browser allows it."
- "Step {n} of {total}". Buttons "Back", "Next step", "Finish".
- Timer: "Start timer" (with minutes field), "Stop timer" or "Clear", "Time is up" when done.
- Food safety rules (`FoodSafetyRules.tsx`): "Food safety rules" (collapsed). Rules include "Wash hands with soap for 20 seconds before cooking and after touching raw meat, poultry, fish or eggs." and "Colour is not a reliable test. Use a food thermometer in the thickest part." Footer: "US figures from FoodSafety.gov. Your country's food agency may give different advice."

I made it (`MadeIt.tsx`):
- Button "I made it". Legend "How was it?". Options "Turned out well", "Fine, can improve", "Did not work yet".
- "How did it taste, and what went wrong? (optional)"; "Photo (optional)"; note "A small copy of the photo is kept in your account. It is not sent to the AI. Delete the dish to remove it."
- Buttons "Save to cookbook" (pending "Saving…") and "Cancel". Success "Saved.". Errors "Could not read this photo. Try another, or save without one." and "Could not save. Your text is kept. Try again.".

**States**
- Empty: "No recipes yet".
- Loading: the busy label on the button and result area.
- Error: message under the form; the draft is kept.
- Success: "Check what I saw", pantry summary, recipe cards, and next actions (Cook mode, I made it, copy, download, regenerate).

**Actions**
- **Find Recipes** → starts a search (uses the model).
- **Search again with this list** → searches with the edited list, without the photo.
- **Fill in an example list** → fills the list.
- **Cook mode / Next step / Back / Finish** → browser only; nothing saved.
- **I made it → Save to cookbook** → saves a dish to the person's account (reversible by deleting the dish, but no delete control was found; see Open questions in README).
- **Copy / Download / Regenerate** → copy or file; regenerate runs the search again.

**Data on this page**: see [data.md](data.md).

## Branches summary

- Empty input → form error.
- Items edited → "Search again" sends only the list.
- Cookbook full (60) → "Your cookbook holds 60 dishes. Delete one first."
- Photo cannot be used → "This photo cannot be used."

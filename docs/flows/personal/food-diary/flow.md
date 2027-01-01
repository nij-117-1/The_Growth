# Food diary: flow

## Steps

1. The person opens `/personal/food-diary`.
2. The page loads the diary for the device's day. While loading it shows "Loading your food diary…" or "Preparing your food diary…".
   - Branch: load fails → the error and "Try again".
3. Consent gate: if the notice has not been accepted, the page shows "Before you start" and "I understand, start my diary". Nothing else is shown.
   - Branch: accepted → the diary opens.
4. The day opens. The person can move between days with **Previous**, **Next** (not past today) and **Back to today**.
5. To add food, press **Add meal** (header on desktop, fixed bar on phones) or an **Add meal** button in the meals card.
6. For a new meal the dialog opens on the input step; editing an existing meal or supplement opens the review step directly. On the input step the person adds a photo, types the foods, and may add a portion, then presses **Estimate**.
   - Branch: nothing added → "Add a photo or type what you ate." (meal) or "Add a label photo or type the product name." (supplement).
   - Branch: estimate fails → the error is shown under the form.
7. The review step shows the estimate. The person checks the basis, the portion, the numbers and the nutrients, and can change them. Then **Save**.
   - Branch: a number is out of range → "Check the numbers: calories and nutrients must be within range."
8. Saving updates the day, the totals and the history chart.
9. The person can edit (**Edit** on a meal), delete (**Delete**, then **Tap again**), log a recent meal again, or manage the supplement shelf.
10. Optional: set a daily calorie target. A low target asks for a tick-box confirmation first.
11. Optional: **Delete all food diary data** (**Tap again to delete everything**).

## Page 1: Food diary (`/personal/food-diary`)

**Identity**
- Route: `/personal/food-diary`. Source: `webui/src/app/(authenticated)/personal/food-diary/page.tsx` and `features/tools/food-diary/components/FoodDiaryPage.tsx`.
- Route group `(authenticated)` is removed from the URL. Server page with a client component.

**Purpose**
- Log meals and supplements, and see the calories and vitamins and minerals for the day and the week.

**Layout regions**
1. Header: title, one-line description, and the desktop **Add meal** button.
2. Day navigation.
3. Status line (errors from actions), when there is one.
4. Two columns on desktop: left = day summary and meals; right = vitamins and minerals and the supplement shelf.
5. Two columns on desktop below: week notes and the 7-day chart.
6. "Your data" section with the delete-all control.
7. Fixed bottom **Add meal** bar on phones.

**On-screen text**

Header and day navigation:
- Title "Food diary". Description "Log what you eat, then see calories and vitamins for the day and the week."
- Buttons "Add meal", "Previous", "Next", "Back to today". Label "Previous day" and "Next day" for icon buttons; the nav group is "Choose a day".
- Day label: the weekday name, day number and short month (for example "Monday 28 Dec" in the format the code produces), followed by " · today" when the day is today. Source: `FoodDiaryPage.tsx` (`dayLabel`).

Loading and errors:
- "Loading your food diary…", "Preparing your food diary…".
- Load failure: the message from the action, with the button "Try again".

Consent (`ConsentNotice.tsx`):
- Title "Before you start". Description "This food diary keeps health-related information. Please read this first."
- Five bulleted points with bold labels: "What is stored:", "What goes to the AI model:", "How good the numbers are:", "Not medical advice:", "Your control:". Text is on the component (read the file for the full sentences).
- Button "I understand, start my diary". While saving: "Saving…".

Day summary (`DaySummary.tsx`):
- Unit "kcal". With a target: "of {n} kcal target" and, when over, "{n} kcal over. Tomorrow is a fresh start.". Progress label "{pct}% of today's calorie target".
- Without a target: "Nothing logged yet." or "No target set. Add one below if it helps you.".
- Macro labels: "Protein", "Carbs", "Fat", "Fibre", "Sodium".
- Target button: "Set a target (optional)" or "Change target". Form label "Daily calorie target (optional)", placeholder "For example 2000". Buttons for save and cancel (the save label is in the component). Help text: "Leave it empty to track without a target. Between 500 and 10,000 kcal. Under 18, set a target only on medical advice."
- Tick-box for advised low targets: it is shown when the low-target message appears.

Meals (`MealList.tsx`):
- Heading "Meals". Description "Add what you eat, one meal at a time." or "{n} logged".
- Empty: "For example", "Breakfast: 2 eggs, 1 slice toast", "~380 kcal", "Photograph your plate or type it. You check the numbers before they are saved.", button "Add meal".
- Recent: "Log a recent meal again", note "Adds a copy to the day you are viewing, at the time now. Change it afterwards with Edit.".
- Each meal: time, name, portion, calories; badges "From label" or "AI estimate", and "Edited" when changed; buttons "Edit {name}" (icon, screen reader) and "Delete" → "Tap again".

Vitamins and minerals (`NutrientPanel.tsx`):
- Heading "Vitamins and minerals". Empty: "Nothing logged yet. Add a meal or a supplement to see them here."
- "Still low so far", note "Below 50% of the daily value. Later meals can still close the gap."
- "Nothing is low so far. Good progress."
- "All nutrients ({n})" (collapsed).

Supplement shelf (`SupplementShelf.tsx`):
- Heading "Supplement shelf". Description "Added to every day automatically. Enter each one once."
- Each item: name, "Dose not set" or the dose, and "{n} nutrients"; buttons "Edit {name}" and "Remove" → "Tap again".

Week (`WeekSummary.tsx`):
- Heading "Your week". Before three logged days: "{n} of 3 days logged in the last week. Log food on 3 days to see a short note here."
- Nothing found: "Nothing stands out in the last 7 days."
- Footer: "Rough, from what you logged. Missed meals change it. Vitamin percentages use one adult reference value, so they are less right for under 18s."
- Notes (from `weekly.ts`): "Fibre was under 30 g on {n} of {days} days. Try beans, oats, wholegrain bread, fruit or vegetables." · "Salt was high on {n} of {days} days. Check labels on sauces, snacks and ready meals." · a nutrient note using foods from a fixed list, for example "Iron looked low on {n} of {days} days. Foods with it: beans, lentils, dark leafy greens or meat."

Chart (`HistoryChart.tsx`):
- Heading "Last 7 days". Average line: "Average {n} kcal on the {n} day(s) you logged." or "No days logged yet.".
- Footer "Target: {n} kcal" when a target is set.

Your data:
- Heading "Your data". Text "Delete everything in the food diary: meals, supplements, your target, and the notice you agreed to."
- Button "Delete all food diary data" → "Tap again to delete everything".

Add or edit dialog (`FoodEntryDialog.tsx`):
- Titles: "Add a meal", "Edit meal", "Add a supplement", "Edit supplement".
- Input step description: "Add a photo, type what you had, or both. The estimate comes next, and you can change it." (meal) or the supplement equivalent on the component.
- Photo label: "Photo of the meal or label (optional)" or "Photo of the supplement label (optional)". Hint: "A close, well-lit photo works best. The photo is sent to the AI model and not stored."
- Text label: "What did you eat?" or "Product name or label text". Placeholders "For example: 2 eggs, 1 slice toast, 1 orange" and "For example: Centrum Adults multivitamin".
- Portion label: "Portion (optional)" or "Dose (optional)". Placeholders "For example: 1 bowl, 200 g" and "For example: 1 tablet".
- Disclosure line: "Your text and photo go to the AI model you have set up, to make this estimate. Nothing is saved until you press Save."
- Buttons: "Estimate" (with "Estimating…" while busy), "Cancel", "Save" or "Save changes".
- Review step description: "Check the numbers before you save. They are estimates unless they were read from a label."
- Basis badges: "From label" or "AI estimate". Basis text: "Read from the label", "Estimated from typical values", "Label and typical values".
- Review fields: "Meal", "Portion". Nutrient fieldset legend "Nutrients for this meal"; field labels "Calories (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)", "Fibre (g)", "Sodium (mg)".
- Supplement review: "Counts toward every day on your shelf.", fields "Name" and "Daily dose", and "To change the amounts, remove this supplement and add it again from the label."
- Empty nutrient list: "No vitamins or minerals were identified."

Messages (from the actions):
- "Please agree to the food diary notice before you add food."
- "Enter a daily target between 500 and 10,000 kcal."
- Low target: "That is very low. Under 1,200 kcal a day, or any target under 18, should only be used when a doctor or dietitian has advised it. Tick the box if one has."
- "Shorten the text: 5,000 characters for food, 200 for the portion."
- "This photo is too large. Choose a photo under 10 MB." · "File must be an image."
- "The diary is full. Delete older meals to add more." · "Your shelf is full. Remove a supplement to add another."
- "That meal is no longer in your diary." · "That supplement is no longer on your shelf."
- "Could not save meal", "Could not save supplement", "Could not remove supplement", "Could not delete meal", "Could not delete food diary", "Could not save calorie target", "Food estimate failed" (default messages).

**States**
- Empty day: "Nothing logged yet." in the summary and the example in the meals card.
- Loading: as above.
- Error: the status line (alert) for action errors; the load error panel with "Try again".
- Success: the diary replaces what is on screen; the dialog closes and the day shown is the day saved.

**Actions**
- Add, edit and save meals and supplements → writes (reversible by deleting, which is confirmed by two taps).
- Delete a meal or supplement → two taps ("Tap again").
- Delete all → two taps; removes everything including consent.
- Set or clear the calorie target → saved at once; a low target needs the tick-box first.

**Data on this page**: see [data.md](data.md).

## Dialog steps

1. Input: photo, text, portion, Estimate.
2. Review: numbers, nutrients, basis, notes, Save.

## Branches summary

- No consent → consent gate only.
- Estimate fails → error under the form; input kept.
- Save refused (consent, full, not found) → the message; the dialog stays open.
- Low calorie target → needs the advice tick-box.

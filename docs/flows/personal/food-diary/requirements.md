# Food diary: requirements

Status key: Built (in code and reachable), Partial, Not built, Unknown.

## Functional

**FOOD-DIARY-FR-01: Consent before any food is added.** Status: Built.
- Acceptance: with no consent, the page shows only "Before you start" and the button "I understand, start my diary"; a direct save or estimate call is refused with "Please agree to the food diary notice before you add food."
- Source: `FoodDiaryPage.tsx` (`ConsentPanel`); `actions.ts` (`consentError`, `saveMealAction`, `analyzeFoodAction`).

**FOOD-DIARY-FR-02: Estimate a meal from a photo or text, without saving.** Status: Built.
- Acceptance: "Estimate" returns a review step; the diary is unchanged until "Save".
- Source: `FoodEntryDialog.tsx`; `actions.ts` (`analyzeFoodAction`).

**FOOD-DIARY-FR-03: Person checks the numbers before saving.** Status: Built.
- Acceptance: the review step shows "Check the numbers before you save. They are estimates unless they were read from a label." and the fields can be changed; "edited" is set when a number is changed.
- Source: `FoodEntryDialog.tsx`; `lib/draft.ts`.

**FOOD-DIARY-FR-04: Add, edit and delete meals.** Status: Built.
- Acceptance: a saved meal appears in the day's list; "Edit {name}" opens the review with the values; "Delete" then "Tap again" removes it.
- Source: `MealList.tsx`; `actions.ts` (`saveMealAction`, `deleteMealAction`).

**FOOD-DIARY-FR-05: Daily totals.** Status: Built.
- Acceptance: the calorie and macro totals equal the sum of the day's meals (supplements have no calorie field); the vitamins list merges by name and unit.
- Source: `lib/totals.ts`; `DaySummary.tsx`; `NutrientPanel.tsx`.

**FOOD-DIARY-FR-06: Supplement shelf counts toward every day.** Status: Built.
- Acceptance: a supplement's nutrients are added to each day's vitamins list; the shelf says "Added to every day automatically."
- Source: `lib/totals.ts` (`dayTotals`); `SupplementShelf.tsx`.

**FOOD-DIARY-FR-07: "Still low so far" under 50% of the daily value.** Status: Built.
- Acceptance: nutrients with a known percentage below 50 appear under "Still low so far" with the note "Below 50% of the daily value. Later meals can still close the gap."
- Source: `lib/totals.ts` (`LOW_DV_PERCENT`, `lowNutrients`); `NutrientPanel.tsx`.

**FOOD-DIARY-FR-08: Optional calorie target, with advice for low values.** Status: Built.
- Acceptance: a target from 500 to 10,000 kcal is saved; under 1,200 kcal (or any target for under-18s, from the body record) is refused until the advice box is ticked.
- Source: `lib/records.ts` (`needsAdvice`, `LOW_TARGET_MESSAGE`); `actions.ts` (`setCalorieTargetAction`); `DaySummary.tsx`.

**FOOD-DIARY-FR-09: Day navigation; future days blocked.** Status: Built.
- Acceptance: "Next" is disabled on today; "Back to today" appears on other days.
- Source: `FoodDiaryPage.tsx`; `lib/days.ts`.

**FOOD-DIARY-FR-10: Last 7 days chart and weekly notes.** Status: Built.
- Acceptance: the chart shows seven days; the week notes appear after three logged days and name the nutrient or pattern.
- Source: `HistoryChart.tsx`; `WeekSummary.tsx`; `lib/weekly.ts`.

**FOOD-DIARY-FR-11: Recent meals can be logged again.** Status: Built.
- Acceptance: "Log a recent meal again" adds a copy to the day on screen with the current time.
- Source: `MealList.tsx`; `FoodDiaryPage.tsx` (`repeatMeal`).

**FOOD-DIARY-FR-12: Delete all data.** Status: Built.
- Acceptance: "Delete all food diary data" → "Tap again to delete everything" empties the diary and the consent; the next load shows the consent gate.
- Source: `FoodDiaryPage.tsx`; `actions.ts` (`deleteAllDiaryAction`).

**FOOD-DIARY-FR-13: Activity log line per day with meals.** Status: Built.
- Acceptance: saving a meal adds "Food diary day" for that day to the Activity log; deleting the last meal for the day removes it.
- Source: `actions.ts` (`saveMealAction`, `deleteMealAction`).

**FOOD-DIARY-FR-14: Photos are not kept.** Status: Built (in the save path).
- Acceptance: the save action stores no image field; the estimate action passes the image to the model only.
- Source: `actions.ts` (`analyzeFoodAction`); `types.ts` (no image field).

**FOOD-DIARY-FR-15: Damaged file is not overwritten.** Status: Built.
- Acceptance: a file that does not match the schema yields "Your food diary could not be read. Nothing was changed." and no write.
- Source: `lib/records.ts` (`parseDiary`); `lib/store.ts`.

**FOOD-DIARY-FR-16: Old addresses redirect.** Status: Built.
- Acceptance: `/tools/food-diary` and `/wellbeing/food-diary` lead to `/personal/food-diary`.
- Source: `webui/next.config.*` (redirects).

## Non-functional

- **Privacy and AI transparency**: the notice says what is stored, what goes to the model, and that the estimate is saved only on Save. Source: `ConsentNotice.tsx`.
- **Not medical advice**: stated in the notice and in notes. Source: `ConsentNotice.tsx`; `lib/prompts.ts`.
- **Retention**: up to 5,000 meals and 50 supplements; no automatic deletion. Source: `types.ts`; `actions.ts` (`MAX_MEALS`, `MAX_SUPPLEMENTS`).
- **Photo size**: 10 MB server limit; browser shrinks first. Source: `actions.ts` (`MAX_PHOTO_BYTES`).
- **Touch**: primary controls 44px on phones. Source: `FoodDiaryPage.tsx`; `MealList.tsx`.
- **Field text**: 16px on touch devices in the Personal layout. Source: `app/(authenticated)/personal/layout.tsx`.

- **Data sent to the model**: the photo (if any), the typed foods or label text, and the portion. Nothing else from the diary is sent. Source: `actions.ts` (`analyzeFoodAction`).
- **eu-compliance-review applies**: health-related data is sent to a model. Controls: the consent gate (FOOD-DIARY-FR-01), the "AI estimate" label, the review step (FOOD-DIARY-FR-03), and the not-medical-advice notice. Evaluate against GDPR consent and transparency (Art. 50 wording) before release.

## Open questions

- The model provider's retention of photos is outside this code. Not verified.
- The `label` and `manual` meal sources are allowed by the schema but no path sets them. Confirm whether they are still needed.
- The "Your week" thresholds (fibre 30 g, sodium 2,400 mg, three-day minimum) are set in code; whether they fit the person's needs was not checked.

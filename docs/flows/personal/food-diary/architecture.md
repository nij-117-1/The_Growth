# Food diary: architecture

Whole-app context: [../../../webui/architecture.md](../../../webui/architecture.md).

## Parts

- **Page** `app/(authenticated)/personal/food-diary/page.tsx` (server component): sets the title and renders the client page.
- **Diary page** `features/tools/food-diary/components/FoodDiaryPage.tsx` (client): loads the diary through a server action, holds the day on screen, and renders all sections. It includes the consent gate.
- **Sections** (client): `DaySummary.tsx` (totals, target), `MealList.tsx` (meals, recent meals), `NutrientPanel.tsx` (vitamins and minerals), `SupplementShelf.tsx`, `WeekSummary.tsx`, `HistoryChart.tsx`.
- **Entry dialog** `components/FoodEntryDialog.tsx` (client): input step (photo, text, portion), estimate call, review step, save.
- **Consent** `components/ConsentNotice.tsx` (client): the one-time notice.
- **Two-tap button** `components/useConfirmTap.ts`: arms a destructive button for a short window (4 seconds by default).
- **Server actions** `features/tools/food-diary/actions.ts` (`"use server"`): load, accept notice, set target, estimate, save and delete meals and supplements, delete all.
- **Store** `lib/store.ts` (server only): reads the diary and applies changes under a file lock.
- **Record rules** `lib/records.ts` (pure): empty diary, parse with schema, build meals and supplements, the low-target rule, the target parser.
- **Totals** `lib/totals.ts` (pure): day totals, merged micronutrients, the "low so far" rule (below 50% DV).
- **Days** `lib/days.ts` (pure): day keys and the day skew rule.
- **Week and recent meals** `lib/weekly.ts` (pure): the weekly notes and recent meals.
- **Drafts** `lib/draft.ts` (pure): turns an estimate or a saved meal into the dialog's form.
- **Prompts** `lib/prompts.ts`: the instructions for the model and the order rule that puts reasoning before numbers.
- **Types** `types.ts`: zod schemas for estimates, meals, supplements and the diary.
- **Shared AI layer**: `features/ai/lib/llm.ts` (`getLlmForCurrentUser`), `features/ai/lib/structured.ts` (`runStructured`, one forced tool call).
- **Shared body record**: `features/body/lib/store.ts` (`readBody`) is read only to check the person's age setting for the low-target rule.
- **Shared activity log**: `features/activity-log/lib/store.ts`.

## Server and browser split

- Everything that reads or writes the diary runs on the server in a server action. The browser shows what the action returns.
- The model is called only on the server (`analyzeFoodAction`). The photo is sent as base64 inside the request and is not written to disk.
- The browser can shrink photos before upload (`prepareImageForUpload`). The server still refuses non-image files and anything over 10 MB.
- Why it matters: the owner is always taken from the signed-in session, and each save re-checks consent and the schema on the server.

## Request path

Load:

```text
Page opens → FoodDiaryPage (browser) → loadDiaryAction(device day)
  → validateIdentity() → readDiary(username) → resolveDay(device day, server day)
  → returns { day, diary } → page shows consent gate or the day
```

Estimate a meal:

```text
Dialog "Estimate" → analyzeFoodAction(photo, text, portion, "meal")
  → validateIdentity() → checks photo type and size, text length
  → readDiary → consent must exist
  → getLlmForCurrentUser() → client for the person's model profile
  → runStructured(instructions, sections, image, MealEstimateSchema, forced tool call)
  → returns estimate to the browser (nothing saved)
```

Save a meal:

```text
Dialog "Save" → saveMealAction(input, existingId?)
  → validateIdentity() → MealInputSchema check → updateDiary under lock
     (consent required; max 5000 meals; edit replaces by id)
  → recordActivity("food-day:<day>", "Food diary day")
  → returns { day, diary } → page replaces the diary on screen
```

## Connections to other apps

- **Activity log**: one "Food diary day" line per day with meals. Removed when the last meal for that day is deleted, or when all data is deleted. See [../activity-log/README.md](../activity-log/README.md).
- **Body**: the age setting from the body record decides whether a low calorie target needs advice (under 18 always does).
- **Nutrition checker** and **Ingredients checker**: separate apps that also call the model. They do not share data with the diary.
- **Settings > AI**: the model profile the person has chosen is used for the estimate. See `features/ai/`.

## AI and external calls

- **What runs on the server**: the estimate request (`analyzeFoodAction`) and the save and delete actions.
- **What user data is sent to the model**: the photo (if any), the typed foods or label text, and the portion. The instructions say to estimate from those sections only.
- **What comes back**: one structured object with a short description, basis, confidence, portion, calories and macronutrients, micronutrients with DV percentages, and notes. It is validated against the schema before use.
- **What the person sees on failure**: the dialog shows the error message, for example "Could not read this photo. Try a JPEG or PNG." or the model error. Nothing is saved on failure.
- **Temperature**: 0.1 (low variation).
- **Notice text shown to the person**: "What goes to the AI model: the photo and text you send when you press Estimate, to produce the numbers. The estimate is sent back to you and saved only when you press Save."
- **eu-compliance-review applies**: personal health-related data is sent to a model. The consent notice and the review step are the controls; see [requirements.md](requirements.md).

## Failure handling

- Damaged diary file: `parseDiary` throws "Your food diary could not be read. Nothing was changed." The file is never overwritten.
- Load failure: the page shows the error and a "Try again" button.
- Save failure with a known reason (consent missing, meal not found, diary full): that message is shown. Any other failure uses a generic "Could not save meal".
- Estimate failure: the dialog keeps the typed text and photo so the person can retry.

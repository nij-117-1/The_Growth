# Nutrition checker: architecture

Whole-app context: [../../../webui/architecture.md](../../../webui/architecture.md).

## Parts

- **Route page** `webui/src/app/(authenticated)/personal/nutrition/page.tsx` (server component): sets the page title and renders the client page.
- **Page** `features/tools/nutrition/components/pages/NutritionPage.tsx` (client): the form, the tool request, the saved draft and result, the history, and the shell.
- **Shell and form parts** (shared with other tools, from `features/learning/explainer/`): `ExplainerPageShell`, `FormActions`, `DraftStatus`, `InputField`, `TextareaField`, `usePersistedState`, `useToolRequest`. The app's own helpers are `features/tools/components/FileUploadField.tsx` and `OptionalSection.tsx`, and `features/tools/lib/prepare-image` for shrinking photos.
- **Result** `components/results/NutritionResult.tsx` (client): score, at-a-glance, nutrient table (desktop) or list (phone), highlights, gaps, cautions, allergens, and result actions.
- **Result actions** `features/learning/explainer/components/ResultActions.tsx` (shared): copy, download, regenerate.
- **History** `components/history/NutritionHistory.tsx` (client): the recent-checks list with two-tap clearing.
- **History rules** `lib/history.ts` (pure): the entry shape, the label, newest-first insertion, the limit of 8, and defensive parsing.
- **Glance rules** `lib/glance.ts` (pure): picks the top gaps and flagged items for "At a glance" (three each).
- **Markdown export** `lib/to-markdown.ts` (pure): turns the result into the text that Copy and Download use.
- **Prompts and schema** `lib/prompts.ts`: instructions, the schema the model must fill, and the order rule (reasoning fields before the number).
- **Types** `types/index.ts`: the nutrient and analysis schemas.
- **Server action** `actions/analyze.ts` (`"use server"`): `analyzeNutritionAction(file, foodText, quantity, goal)`.

## Server and browser split

- The form, the draft and the history are in the browser only. They are stored with `usePersistedState` in the browser's local storage under keys that start with `tools.nutrition.v1`.
- The only server call is `analyzeNutritionAction`. It checks the input, calls the model, and returns the result. It saves nothing.
- Why it matters: a check leaves no server record. Clearing the browser data removes the history; the server cannot restore it.

## Request path

```text
Person presses "Check Nutrients"
  → NutritionPage → prepareImageForUpload (browser, shrinks a photo)
  → useToolRequest → analyzeNutritionAction(file, food_text, quantity, goal)
     → checks: photo or text present; text ≤ 5,000 characters; quantity and goal ≤ 200 each
     → photo must be an image, ≤ 10 MB; converted to base64
     → getLlmForCurrentUser() → model client for the person's profile
     → runStructured(instructions, sections, image, nutritionSchema, forced tool call "report_nutrition")
     → returns { ok, data } or { ok: false, error }
  → page stores the result in local storage and adds it to the history
  → NutritionResult shows the answer
```

## Connections to other apps

- **Food diary**: a separate app; the two do not share data. See [../food-diary/README.md](../food-diary/README.md).
- **Ingredients checker**: a separate app with its own storage. See [../ingredients/README.md](../ingredients/README.md).
- **Learning explainer shell and result actions**: shared layout components used by this tool; see `features/learning/explainer/`.
- **Model settings**: the person's chosen model profile (Settings > AI) is used through `getLlmForCurrentUser()`.

## AI and external calls

- **What runs on the server**: the model call in `analyzeNutritionAction`, with temperature 0.1.
- **What user data is sent to the model**: the photo (if any, as an image), the typed foods or label text, the quantity, and the goal. The instructions say to use only those sections.
- **What comes back**: one structured object: items checked, nutrients (name, category, amount, percent daily value, status), vitamin highlights, likely gaps, cautions, summary, health score, basis, portion assumed and allergens. It is checked against the schema.
- **What the person sees on failure**: the form shows the error (for example "Add a photo or type the foods you want checked." or the model error). The previous result stays.
- **Label on output**: "AI reading of your label" or "AI-generated estimate", and the note "Real amounts vary with recipe, brand, and portion." is shown.
- **What the form note says**: "Your photo and text are sent to an AI model. The app does not keep the photo. Your text, your last result and recent checks stay in this browser."
- **eu-compliance-review applies**: health-related data (diet, goals, allergens) is sent to a model. The notice, the estimate label and the cautions are the controls; see [requirements.md](requirements.md).

## Failure handling

- Photo too large or not an image: an error under the photo field.
- Model failure: the server logs the error and returns the message; the page shows it under the form.
- Local storage damage: stored values are parsed defensively, so a damaged entry is dropped, not shown.

# Ingredients checker: architecture

Whole-app context: [../../../webui/architecture.md](../../../webui/architecture.md).

## Parts

- **Route page** `webui/src/app/(authenticated)/personal/ingredients/page.tsx` (server component): sets the title and renders the client page.
- **Page** `features/tools/ingredients/components/pages/IngredientsPage.tsx` (client): form, example fill, persisted text and result, request handling, the result area and result actions.
- **Result** `components/results/IngredientsResult.tsx` (client): headline, score chip, allergens, "Not certain", risk factors, "Why this score", the avoid-match block and the list of ingredients read.
- **Headline rules** `lib/headline.ts` (pure): the one-line answer and its tone (avoid, caution, neutral, unknown), built from the saved result only so a reload shows the same line.
- **Prompts and schema** `lib/prompts.ts`: instructions, the schema the model fills, and the order rule (reasoning fields before the level).
- **Markdown export** `lib/to-markdown.ts` (pure): turns the result into the text used by Copy and Download.
- **Types** `types/index.ts`: the result schema and the health level schema.
- **Server action** `actions/check.ts` (`"use server"`): `checkIngredientsAction(file, manualText, avoid)`.
- **Shared parts**: the same explainer shell, form fields, persisted state and result actions as the Nutrition checker (`features/learning/explainer/`), plus `features/tools/components/FileUploadField.tsx` and `OptionalSection.tsx`, and `features/tools/lib/prepare-image`.

## Server and browser split

- The form text, the avoid text and the last result are kept in browser local storage (keys below).
- The photo is kept only in memory in the page; it is not stored.
- The only server call is `checkIngredientsAction`. It checks the input, calls the model, and returns the result. It saves nothing.

## Request path

```text
Person presses "Analyze Ingredients"
  → IngredientsPage → prepareImageForUpload (browser, shrinks a photo)
  → checkIngredientsAction(file, manual_text, avoid)
     → needs a photo or text; text ≤ 5,000 characters; avoid ≤ 500 characters
     → photo must be an image, ≤ 10 MB; converted to base64
     → getLlmForCurrentUser() → model client for the person's profile
     → runStructured(instructions, sections: "Manual text input", "Things to avoid", image, ingredientsSchema, forced tool call "report_ingredient_health")
     → adds checked_for (the avoid text) to the result
  → page stores the result in local storage and shows it
  → resultHeadline(result) → the one-line answer above the details
```

## Connections to other apps

- **Nutrition checker**: a separate tool with its own storage; see [../nutrition/README.md](../nutrition/README.md).
- **Food diary**: no data shared; see [../food-diary/README.md](../food-diary/README.md).
- **Shared explainer shell**: layout and result actions, see `features/learning/explainer/`.
- **Model settings**: the chosen model profile (Settings > AI) is used through `getLlmForCurrentUser()`.

## AI and external calls

- **What runs on the server**: the model call, temperature 0.1.
- **What user data is sent to the model**: the photo of the ingredients list (if any), the typed ingredients, and the person's avoid list. The instructions say to use the typed list as a correction when the photo is blurry, and never to invent ingredients.
- **What comes back**: extracted ingredients, risk factors, allergens, matches to the avoid list, uncertainty, a summary, and a health level (1 to 5). It is checked against the schema before use.
- **What the person sees on failure**: an error under the form (the model's message or "Add a photo or type the ingredients to analyze." for empty input). The previous result stays.
- **Label on output**: the result is presented with the note "Your photo and text are sent to an AI model. The app does not keep the photo; your text and last result are saved as a draft." and "AI-generated. Sends this list and your preferences to an AI model." is shown on the related tool pages.
- **Safety wording**: the model is told never to state that a product is safe; the avoid block says "This is not a guarantee. Read the label."
- **eu-compliance-review applies**: allergy and diet information is sent to a model and may influence food decisions. The label, the "Not certain" section and the "Read the label" wording are the controls; see [requirements.md](requirements.md).

## Failure handling

- Photo problems: shown under the photo field ("File must be an image.", "This photo is too large. Choose a photo under 10 MB.", or "Could not read this photo.").
- Model failure: the server logs the error; the page shows the message.
- Damaged saved result: parsed defensively; an unreadable result is not shown.

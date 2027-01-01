# Vision Converter: architecture

## Parts

- **Page route** `webui/src/app/(authenticated)/general/vision/page.tsx`: a dynamic server component. It loads the person's saved Markdown on the server (`loadSavedVision`) and passes it to the page as `initialMarkdown`.
- **VisionConverterPage** `webui/src/features/utilities/vision-converter/components/pages/VisionConverterPage.tsx` (client): the image picker, the focus presets, the instruction field, the submit row, and the result or empty state. Uses `ExplainerPageShell`.
- **VisionConverterResult** `.../components/results/VisionConverterResult.tsx` (client): the result card with **Edit** / **Preview**, **Copy**, **Download**, **Share**, the AI note, the comparison disclosure, and the source text area.
- **convertImageAction** `.../actions/convert.ts` (Server Action): checks the image size and type, calls the model, saves the Markdown, and returns `{ ok, data }` or `{ ok: false, error }`. **clearVisionResultAction** clears the saved result.
- **convertImage** `.../lib/generators.ts` (server-only): builds the model request (one labelled section and the image) and returns normalised Markdown.
- **Schema and instructions** `.../lib/schema.ts`: the output schema (one Markdown field) and the instructions for the model.
- **Normalise** `.../lib/normalize.ts`: turns the model's reply into plain Markdown and removes an outer code fence when the whole answer is wrapped in one.
- **Image preparation** `.../lib/image.ts` (browser only): resizes the picture so its longest side is at most 1,024 pixels, re-encodes it as JPEG at quality 0.7, then 0.5, then 0.35 until the text is within the size limit, and turns it into base64.
- **Presets** `.../lib/presets.ts`: four ready-made focus choices. A preset only fills the instruction text.
- **Validation** `.../lib/validate.ts`: the default instruction (**Convert the image to markdown.**), the 1,000-character limit, and the checks for a chosen image.
- **Saved state** `.../lib/persistence.ts` and `.../lib/storage.ts` (server-only): the saved shape (instruction and Markdown) and the read and write through the user-data store.
- **User-data store** `webui/src/features/user-data/lib/user-data-store.ts`: reads and writes the per-user JSON file under the app data folder.
- **Shared pieces**: `usePersistedState` and `useToolRequest` and the explainer shell (`webui/src/features/learning/explainer/...`), `FileUploadField` (`webui/src/features/tools/components/FileUploadField.tsx`), and `MarkdownContent` (`webui/src/components/ui/markdown-content`).

## Server and browser split

- **Browser:** choosing or pasting the image, resizing and encoding it, the instruction, the presets, the preview, editing, copying, downloading and sharing. The image is prepared in the browser before it leaves the device.
- **Server:** the convert action, the call to the model, and the save of the Markdown. The browser never holds the model key.
- **Why it matters:** only the resized JPEG and the instruction go to the server. The original file is not uploaded, and the server stores only the Markdown result.

## Request path

```
Choose or paste an image → FileUploadField (accept PNG, JPG, WEBP)
  → Convert to Markdown → VisionConverterPage.tool.execute
  → prepareImageForModel (browser: resize to 1,024 px longest side, JPEG, base64)
  → convertImageAction (server)
       size check (≤ 1,400,000 base64 characters) → type check (image/jpeg)
       → getLlmForCurrentUser (identity, per-user AI limit, model)
       → convertImage → runStructured (one "Instruction" section + the image)
       → model returns Markdown through one forced tool call → normalizeMarkdown
       → saveVision({ instruction: "", markdownOutput }) (a failed save does not discard the result)
       → { ok: true, data: { markdownOutput, saved } }
  → browser shows the result; if not saved, the toast asks the person to copy or download it
```

Clear: `clearVisionResultAction` writes the empty saved state. Reset only sets the instruction back to the default.

## Connections to other apps

- None. The saved result is private to this app. The Markdown is not read by Notes or any other app, and the app reads nothing from another app.

## AI and external calls

- **AI model (server):** one request per conversion. The request contains the labelled instruction section (**Instruction**, with the default text if the field is empty), and the image as JPEG. Temperature is fixed in code at 0.5. The model must answer through one forced tool call named `return_markdown`.
- **What the model sees:** the image (resized) and the instruction. The app does not send the saved result or other data.
- **What comes back:** Markdown text. If the model sends an empty value, the person sees **The model returned no Markdown. Try a clearer image or a more specific instruction.**
- **On failure:**
  - Not set up: **Add a model profile in Settings > AI, or ask an admin to configure a shared key.**
  - Too many requests: **You have made many AI requests in a short time. Wait a minute and try again.**
  - Image too big: **This image is too large. Try a smaller image.**
  - Bad type on the server: **This image could not be read. Choose it again.**
  - Other failures: the message from the model call, or **Conversion failed. Please try again.**
- Every result is labelled: **AI-generated from your image. Check it against the original before you use it.**
- eu-compliance-review applies: the image can contain personal information (faces, documents, names), and it is sent to the model.

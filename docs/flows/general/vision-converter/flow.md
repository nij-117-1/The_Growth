# Vision Converter: flow

## Steps

1. **Open the page** at `/general/vision`. The last saved Markdown (if any) shows in the result card. The instruction is restored from the browser.
2. **Choose an image**, in one of three ways:
   - Pick a file (the field is labelled **Image**; the drop area says **Choose an image**).
   - Drag a file onto the drop area.
   - Paste a screenshot with Ctrl+V (anywhere on the page, when the clipboard holds an image).
   - Branch: a file that is not an image shows **That file is not an image. Choose a PNG, JPG, or WEBP.** and is not taken.
3. **Choose a focus** (optional): tap one of the presets **Whole image**, **Tables and prices**, **Notes and headings**, **Code or commands**. The preset fills the instruction field. Or type your own instruction.
   - Branch: the instruction is limited to 1,000 characters.
4. **Press Convert to Markdown.** The browser resizes and encodes the image, then the server calls the model. The button shows **Converting image…** and the progress text **Preparing and converting your image…** appears.
   - Branch: no image chosen shows **Choose an image to convert first.**
   - Branch: failure shows the message under the form. The image and instruction are kept.
5. **Read the result.** The Markdown is shown as a formatted document.
   - Branch: an empty reply shows **The model returned no Markdown. Try a clearer image or a more specific instruction.**
   - Branch: the result could not be saved on the server: a toast says **The result could not be saved. Copy or download it before you leave.**
6. **Check or edit** (optional): press **Edit** to change the Markdown text. A notice then says **Your edits are on this page only and are not saved.** Press **Preview** to go back.
7. **Use the result:** **Copy** (then **Copied**), **Download** (saves `converted-markdown.md`), or **Share** (where the browser supports it).
8. **Compare** (optional): open **Compare with your image** to see the picture beside the result. Available only after a conversion in this browser session.
9. **Start over:**
   - **Reset to defaults** (status control) puts the instruction back to the default. The saved result stays.
   - **Clear saved draft** removes the image, the on-screen result and the saved result.

## Page: Vision Converter

### Identity

- Route: `/general/vision`.
- Source: `webui/src/app/(authenticated)/general/vision/page.tsx` (dynamic server component; loads the saved result and renders the client page).
- Route group: `(authenticated)`. The real URL is `/general/vision`.
- Component: `webui/src/features/utilities/vision-converter/components/pages/VisionConverterPage.tsx` (client).

### Purpose

Turn a picture of text, a table or a diagram into Markdown that the person can copy, edit or download.

### Layout regions

1. Page header: title and description, with the draft status control on the right.
2. Form side: the image field, the focus presets, the instruction field, the submit row with the AI note.
3. Result side: the result card (title, actions, AI note, comparison disclosure, preview or source).
4. Empty state (on the result side before any result).

### On-screen text

Header and shell (source `VisionConverterPage.tsx`, `ExplainerPageShell`):

- Title: **Vision Converter**.
- Description: **Stop retyping what is in a picture: turn a screenshot, photo of a page, table or whiteboard into Markdown you can copy and edit.**
- Busy label: **Preparing and converting your image…**.

Image field (`VisionConverterPage.tsx`, `features/tools/components/FileUploadField.tsx`):

- Label **Image**.
- Hint **PNG, JPG, or WEBP. You can also paste a screenshot with Ctrl+V. Resized in your browser before it is sent.**
- Drop area: **Choose an image** and **Take a photo, pick from your library, or drop a file here**.
- Preview alt text **Selected file preview**; buttons with names **Choose a different file** and **Remove selected file**.

Focus presets (`lib/presets.ts`):

- Legend **What to focus on**.
- Buttons **Whole image**, **Tables and prices**, **Notes and headings**, **Code or commands**. The pressed preset is marked with a check and aria-pressed.

Instruction field:

- Label **Instruction (optional)**. Hint **Tell the model what to focus on.** Placeholder **e.g. Extract all tables and headings.**
- Default instruction text (`lib/validate.ts`): **Convert the image to markdown.**

Submit row:

- Button **Convert to Markdown**, pending **Converting image…**.
- Note **AI-generated. Your image and instruction are sent to the AI model set up for your account. This app does not keep the image.**

Empty state (`VisionConverterPage.tsx`):

- Title **No conversion yet**.
- Text **For example, a photo of a price list becomes a table: | Item | Price |. The Markdown appears here, ready to edit, copy or download.**

Result card (`VisionConverterResult.tsx`):

- Card title **Converted Markdown**.
- Buttons: **Edit** (or **Preview** while editing). **Copy** (or **Copied** for two seconds). **Download** (its name for screen readers is **Download Markdown file**). **Share** (name **Share Markdown**).
- Share text title **Converted Markdown**.
- AI note **AI-generated from your image. Check it against the original before you use it.**
- Comparison disclosure **Compare with your image**; picture alt text **The image you converted**.
- Unsaved edit notice **Your edits are on this page only and are not saved. Copy or download them before you leave.**
- Source area name **Markdown source**.
- Empty reply text **The model returned no Markdown. Try a clearer image or a more specific instruction.**

Toasts and messages:

- **Image pasted. Press Convert to Markdown.** (after a paste)
- **The result could not be saved. Copy or download it before you leave.**
- **Could not copy. Use Download instead.**
- **That file is not an image. Choose a PNG, JPG, or WEBP.**
- **Choose an image to convert first.**
- **Instruction must be 1000 characters or fewer.** (from `validate.ts`; the field also stops at 1,000 characters.)
- **This image is too large even after resizing. Try a smaller image.** (browser, `lib/image.ts`).
- **Could not read the selected image. Try another one.** and **Could not load the image. Try a PNG, JPG, or WEBP file.** (browser, `lib/image.ts`).
- **This image is too large. Try a smaller image.** and **This image could not be read. Choose it again.** (server, `actions/convert.ts`).
- **Add a model profile in Settings > AI, or ask an admin to configure a shared key.** (`AiNotConfiguredError`, `features/ai/lib/llm.ts`).

### States

- **Empty:** **No conversion yet** and the example sentence. Nothing is sent.
- **Loading:** **Converting image…** on the button, and the progress line **Preparing and converting your image…**. The image and instruction stay visible and disabled.
- **Error:** the message appears under the form (the shared error banner). The image and the instruction are kept for a retry.
- **Success:** the formatted Markdown with the actions above. If the save failed, the toast asks for a copy or download.

### Actions

- **Convert to Markdown:** sends the image and instruction; one model call. No confirm.
- **Presets:** fill the instruction. No confirm.
- **Choose a different file / Remove selected file:** change or remove the image before converting.
- **Edit / Preview:** switch between the source view and the formatted view. Edits are kept on the page only.
- **Copy / Download / Share:** copy or save the current Markdown (edited or not). No confirm.
- **Reset to defaults:** sets the instruction back to the default. Asks for a second tap (**Tap again to reset**). The saved result is not touched.
- **Clear saved draft:** removes the image, the result on the page and the saved result. Asks for a second tap (**Tap again to clear**).

### Data on this page

See `data.md`.

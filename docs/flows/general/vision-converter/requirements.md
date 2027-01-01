# Vision Converter: requirements

Status key: Built (code does it and the check was read), Partial, Not built, Unknown.

## Functional

- **VISION-CONVERTER-FR-01** Built. A person can choose an image and get it converted to Markdown.
  - Acceptance: with an image chosen, **Convert to Markdown** shows a formatted result in **Converted Markdown**.
  - Source: `components/pages/VisionConverterPage.tsx`; `actions/convert.ts`; `lib/generators.ts`.
- **VISION-CONVERTER-FR-02** Built. Only PNG, JPG and WEBP files are accepted by the picker, and other files are refused.
  - Acceptance: choosing a text file shows **That file is not an image. Choose a PNG, JPG, or WEBP.**; the file is not taken.
  - Source: `VisionConverterPage.tsx` (`chooseFile`); `FileUploadField` `accept="image/png,image/jpeg,image/webp"`.
- **VISION-CONVERTER-FR-03** Built. A screenshot on the clipboard can be pasted with Ctrl+V.
  - Acceptance: pasting an image shows **Image pasted. Press Convert to Markdown.** and selects it; pasting text does not take the image path.
  - Source: `VisionConverterPage.tsx` (`handlePaste`).
- **VISION-CONVERTER-FR-04** Built. Conversion is refused without an image.
  - Acceptance: pressing **Convert to Markdown** with no image shows **Choose an image to convert first.** and sends nothing.
  - Source: `VisionConverterPage.tsx` (`handleSubmit`).
- **VISION-CONVERTER-FR-05** Built. The image is resized in the browser before it is sent, so the longest side is at most 1,024 pixels and it is sent as JPEG.
  - Acceptance: the request contains `mimeType` `image/jpeg` and a base64 text within the browser limit.
  - Source: `lib/image.ts` (`MAX_IMAGE_DIMENSION`, `JPEG_QUALITIES`).
- **VISION-CONVERTER-FR-06** Built. The person can choose a focus from four presets, or type an instruction of up to 1,000 characters.
  - Acceptance: pressing **Tables and prices** fills the instruction with that preset's text; the chip shows as pressed; typing more than 1,000 characters is stopped.
  - Source: `lib/presets.ts`; `lib/validate.ts` (`INSTRUCTION_MAX`); `VisionConverterPage.tsx`.
- **VISION-CONVERTER-FR-07** Built. The saved result is kept per signed-in person and shows again on the next visit.
  - Acceptance: after a successful conversion, a reload shows the same Markdown.
  - Source: `lib/storage.ts` (`loadSavedVision`, `saveVision`); `webui/src/app/(authenticated)/general/vision/page.tsx`.
- **VISION-CONVERTER-FR-08** Built. The person can edit the Markdown and switch back to the formatted view, and the edits are not saved.
  - Acceptance: pressing **Edit** shows **Markdown source**; changing it shows **Your edits are on this page only and are not saved.**
  - Source: `components/results/VisionConverterResult.tsx`.
- **VISION-CONVERTER-FR-09** Built. Copy, Download and Share use the current text, edited or not.
  - Acceptance: **Download** saves `converted-markdown.md` with the edited text; **Copy** changes to **Copied** for two seconds.
  - Source: `VisionConverterResult.tsx` (`handleCopy`, `handleDownload`, `handleShare`).
- **VISION-CONVERTER-FR-10** Built. **Clear saved draft** removes the image, the on-screen result and the saved result.
  - Acceptance: after the second tap on **Tap again to clear**, the result card is gone and a reload shows no saved result.
  - Source: `VisionConverterPage.tsx` (`reset`); `actions/convert.ts` (`clearVisionResultAction`).
- **VISION-CONVERTER-FR-11** Built. **Reset to defaults** restores the instruction only, and keeps the saved result.
  - Acceptance: after the second tap on **Tap again to reset**, the instruction is the default and the result is unchanged.
  - Source: `VisionConverterPage.tsx` (`resetInstruction`).
- **VISION-CONVERTER-FR-12** Built. A failed save does not discard a finished conversion.
  - Acceptance: with the save failing, the result still shows and the toast **The result could not be saved. Copy or download it before you leave.** appears.
  - Source: `actions/convert.ts` (`saved` flag); `VisionConverterPage.tsx` (`onSuccess`).
- **VISION-CONVERTER-FR-13** Built. The original image is not stored.
  - Acceptance: no write of the image to `DATA_DIR` or local storage; the saved file holds only `instruction` and `markdownOutput`.
  - Source: `actions/convert.ts` (saves Markdown only); `lib/persistence.ts`.
- **VISION-CONVERTER-FR-14** Built. Each result is labelled AI-generated.
  - Acceptance: **AI-generated from your image. Check it against the original before you use it.** is shown above the document.
  - Source: `VisionConverterResult.tsx`.
- **VISION-CONVERTER-FR-15** Built. The comparison picture can be shown next to the result.
  - Acceptance: **Compare with your image** opens the picture of the converted file, after a conversion in this session.
  - Source: `VisionConverterResult.tsx` (`sourceUrl`); `VisionConverterPage.tsx` (`convertedFrom`).
- **VISION-CONVERTER-FR-16** Partial. The convert action checks the image size on the server.
  - Acceptance: an image over the server limit is refused with **This image is too large. Try a smaller image.**
  - Source: `actions/convert.ts` (`MAX_BASE64_CHARS`).
  - Why Partial: the server limit (1,400,000) is larger than the browser limit (900,000), and the code comment says they match. Not changed here.
- **VISION-CONVERTER-FR-17** Built. The conversion is refused for a person with no model set up.
  - Acceptance: with no model profile, the message **Add a model profile in Settings > AI, or ask an admin to configure a shared key.** appears.
  - Source: `webui/src/features/ai/lib/llm.ts` (`AiNotConfiguredError`).
- **VISION-CONVERTER-FR-18** Built. The page is reachable only when signed in.
  - Acceptance: a signed-out visit is sent away by the `(authenticated)` layout; the saved result loader also checks identity.
  - Source: `webui/src/app/(authenticated)/layout.tsx`; `lib/storage.ts` (`validateIdentity`).

## Non-functional

- **VISION-CONVERTER-NFR-01** Built. Touch targets are 44px up to `lg`; text in the source area is 16px on phones.
  - Acceptance: buttons carry `h-11` below `lg`; the source area is `text-base`.
  - Source: `VisionConverterPage.tsx`; `VisionConverterResult.tsx`; `webui/src/app/(authenticated)/general/layout.tsx`.
- **VISION-CONVERTER-NFR-02** Built. Language: the interface text is English.
  - Acceptance: visible strings in the page and result components are English.
  - Source: the component files.
- **VISION-CONVERTER-NFR-03** Unknown. Retention of the image by the model provider is not in this app's control; the app says it does not keep the image. No retention period is stated in the code for the saved Markdown.
  - Acceptance: a written statement from the model provider, and an owner decision on the saved Markdown's retention. Not checked here.
  - Source: `VisionConverterPage.tsx` (note **This app does not keep the image.**).

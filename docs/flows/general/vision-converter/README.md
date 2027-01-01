# Vision Converter

## Summary

The Vision Converter turns an uploaded image (a screenshot, a photo of a page, a table, or a whiteboard) into Markdown text that the person can copy, edit or download. The image is resized in the browser, sent to the AI model set up for the person's account, and the returned Markdown is shown as a formatted preview, with an editable source view.

The last result is saved on the server for the signed-in person, so it comes back on the next visit. The image itself is not kept. The app says so on the page.

## Where it is reached

- Navigation board: the General category, section **Start here**, as **Vision Converter** (`/general/vision`). Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Every URL:
  - `/general/vision` (the only page of this app).
- Redirects from old addresses (`MOVED_ADDRESSES` in `webui/src/features/navigation/lib/app-categories.ts`):
  - `/tools/vision` goes to `/general/vision`.
  - `/utilities/vision` goes to `/general/vision`.
- The General category hub (`/general`) lists it.
- Page title metadata: **Vision Converter | Tools**. The on-page title is **Vision Converter**.

## Sub-apps, tabs, and modes

None as separate apps. Inside the page there are two modes of the result card:

- **Preview** (the default): the Markdown is shown as a formatted document. The button is labelled **Edit**.
- **Edit**: the Markdown source is in a text area labelled **Markdown source**. The button is labelled **Preview**.

There is also a disclosure, **Compare with your image**, that shows the picture beside the result. It exists only for the current browser session, after a fresh conversion.

## Access

- The page is inside the `(authenticated)` route group. The layout checks sign-in (`validateIdentity`) and account readiness (`requireAccountReady`).
- The page server component calls `loadSavedVision`, which calls `validateIdentity` and reads only that person's saved result.
- The convert action calls `getLlmForCurrentUser`, which checks identity again and applies the per-user AI request limit. If no model is set up for the account, the person sees **Add a model profile in Settings > AI, or ask an admin to configure a shared key.**

## Exits and outcomes

- **Copy:** copies the Markdown (edited or not). The button shows **Copied** for two seconds.
- **Download:** saves a file named `converted-markdown.md`.
- **Share:** shown only where the browser can share. Shares the Markdown as text, with the title **Converted Markdown**.
- **Reset** (in the status control, as **Reset to defaults**): puts the instruction back to the default. The saved result is kept.
- **Clear** (in the status control, as **Clear saved draft**): removes the image, the on-screen result, and the result saved on the server.
- **Leave the page:** the saved result stays. Edits made in the Edit view are lost unless copied or downloaded first.
- **Outcomes:**
  - A Markdown result.
  - An empty result: **The model returned no Markdown. Try a clearer image or a more specific instruction.**
  - A failure message in the form.

## Index

- `architecture.md`: parts, server and browser split, request path, and AI calls.
- `flow.md`: steps and the page specification.
- `design.md`: layout, patterns, colour roles, and interaction rules.
- `data.md`: the saved result, the browser instruction cache, and what is sent to the model.
- `requirements.md`: numbered requirements with status.
- Architecture of the whole webui: `../../../webui/architecture.md`.

## Open questions

- **Size limits do not match.** The browser keeps the encoded image at 900,000 characters or less (`lib/image.ts`, `MAX_BASE64_CHARS`). The server action accepts up to 1,400,000 (`actions/convert.ts`, `MAX_BASE64_CHARS`), and the action's own comment says the two match. The server limit is looser than the browser limit. Not changed here.
- The page at phone widths, the comparison panel's layout and the share sheet were not run in a browser. Checked by reading the classes and code.
- The AI output quality and the handling of tables were not tested against real images.
- Whether a direct call to the convert action without a session is refused was not tested. The code calls `getLlmForCurrentUser`, which checks identity.

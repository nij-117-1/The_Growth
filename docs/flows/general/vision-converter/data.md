# Vision Converter: data

## Stored records

### 1. Saved result (server, one per person)

- **Name:** the saved Vision Converter state, namespace `vision-converter`.
- **Storage:** a JSON file in the app data folder, named `vision-converter.json` under the person's folder: `<user-data folder>/<username>/vision-converter.json`. The user-data folder is `USER_DATA_DIR` if set, otherwise `DATA_DIR/user-data`.
- **Owner key:** the signed-in username, from `validateIdentity()` on the server. The browser cannot choose it.
- **Write frequency:** once per successful conversion, and once when **Clear saved draft** is used (an empty state is written). Writes use the shared locked, atomic JSON writer.

Fields:

- **instruction**: text. Always written as an empty string by the convert action. Kept so the shape matches older readers. Set by the app. Optional.
- **markdownOutput**: text or nothing. The Markdown result. Set by the model and the app. `null` when nothing is saved. Required in shape; may be `null`.

Example record (made-up values):

```
Example:
  instruction: ""
  markdownOutput: "# Price list\n\n| Item | Price |..."
```

The table in the example is written here as a literal value inside a code block. It is the stored text, not a table in this document.

### 2. Instruction cache (browser, one per browser)

- **Name:** the instruction text, key `tools.vision-converter.v1.instruction`.
- **Storage:** the browser's local storage on this device. Not sent to the server.
- **Owner key:** none; the value belongs to whoever uses that browser.
- **Write frequency:** on each change of the instruction field.
- Field: the instruction text, up to 1,000 characters, or the default text **Convert the image to markdown.**

### 3. Image (not stored)

- The picture is held in the page's memory while the page is open, for the conversion and the **Compare with your image** panel.
- It is resized and converted to JPEG in the browser (longest side at most 1,024 pixels; base64 text at most 900,000 characters after the best JPEG quality fits).
- It is not written to the server, the app data folder or local storage. A reload removes it.

## What is sent out

- **To the AI model** (from the server, for one conversion):
  - The instruction, in a labelled section named **Instruction** (the default text if the field is empty).
  - The image, as JPEG.
  - Nothing else: the saved result and other data are not sent.
- **To nobody else.**

## Data received

- The model returns one Markdown text field. The app normalises it and stores it in `markdownOutput` (section 1).

## Lifecycle

- **Created:** the saved result on the first successful conversion; the instruction cache on the first change to the field.
- **Changed:** each new successful conversion replaces the saved Markdown. Edits made in the Edit view are not saved; they stay on the page until a reload.
- **Deleted:** **Clear saved draft** (after a second tap, **Tap again to clear**) writes an empty state (`instruction: ""`, `markdownOutput: null`). The file is not removed, only emptied.
- **Exported:** **Download** saves `converted-markdown.md` to the person's device. **Copy** and **Share** send the text out through the browser.
- **Old records:** one saved result per person. A new conversion replaces it. No history is kept.

## Links to other apps' data

None. The saved result is not read by any other app.

## Open questions

- Whether the saved file is written on a real account was not checked. The path and field names are read from `storage.ts`, `persistence.ts` and `user-data-store.ts`.
- The saved Markdown may contain personal information read from the picture. It stays in the person's folder on the server, and no retention period is set in the code.

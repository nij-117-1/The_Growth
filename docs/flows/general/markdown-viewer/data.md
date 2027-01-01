# Markdown Viewer: data

## Stored records

### 1. Document text (this browser only)

- **Name:** the saved text of the editor.
- **Storage:** the browser's local storage on this device. Key: `tools.markdown-viewer.content.v1:` followed by the signed-in username. The username is set by the server and passed to the page as `owner`.
- **Owner key:** the signed-in username. The key keeps the text of two people who use the same browser apart.
- **Server copy:** none. Nothing about the text is sent to or kept on the server, and nothing is written to the app data folder.
- **Write frequency:** on every change to the editor (each keystroke), written at once.
- **Value:** one text value, the whole Markdown document. No size limit is set in the code; the browser's local storage limit applies.

Fields: there are no fields. The value is the text.

The file name used for a download is kept in the page's memory only. It is not saved.

### 2. Opened or downloaded file (not stored)

- **Open file:** reads the chosen file in the browser (`file.text()`). The text replaces the editor content. The file is not uploaded. The file's base name, with `.md` at the end, becomes the download name for the session.
- **Download:** creates a file in the browser from the text (UTF-8 Markdown) and starts a download. The file is kept by the device, not by the app.

## What is sent out

- **Nothing by default.** The editor, preview, copy, download and open-file steps all run in the browser.
- **Speech (only if the Listen control is used):** with the browser voice, nothing leaves the browser. With server voice set up, each passage of the text is sent to the app's speech route (`/api/voice/speak`), which converts it to audio.

## Data received

None. The app does not fetch remote data.

## Example record

This is an **Example** of the saved value, with made-up text:

```
key: tools.markdown-viewer.content.v1:<signed-in username>
value: "# Trip plan\n\n- [x] Book train\n- [ ] Pack charger"
```

## Lifecycle

- **Created:** the first change to the editor, or a replace by **Open file** or **Sample**. The sample shown on the first visit is not saved until something changes.
- **Changed:** each keystroke, open, sample, clear and replace.
- **Deleted:** **Clear** empties the text (the saved value becomes an empty string; it is not removed). Browser data clearing removes it too.
- **Exported:** **Download** saves a `.md` file; **Copy** copies the text.
- **Old records:** one value per person per browser. There is no history.

## Links to other apps' data

None. Notes keeps its own files in its own folder and does not read this value.

## Open questions

- Local storage is per browser, so the text does not follow the person to another browser or device. Read from the code; not tested in two browsers.
- The local storage limit in each browser was not measured. A very large file may fail to save; the page then shows **Not saved in this browser**.

# Markdown Viewer

## Summary

The Markdown Viewer lets a person write or paste Markdown text and see how it looks when formatted. It can also open a `.md`, `.markdown` or `.txt` file from the device, and it can copy or download the text. Everything happens in the browser: the text is kept in this browser's local storage and is never uploaded by the app.

The preview shows headings, lists, tables, task lists, strikethrough, code blocks and maths. A **Sections** list jumps to any heading in the document.

## Where it is reached

- Navigation board: the General category, section **Tools**, as **Markdown Viewer** (`/general/markdown-viewer`). Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Every URL:
  - `/general/markdown-viewer` (the only page of this app).
- Redirects from old addresses (`MOVED_ADDRESSES` in `webui/src/features/navigation/lib/app-categories.ts`):
  - `/tools/markdown-viewer` goes to `/general/markdown-viewer`.
  - `/utilities/markdown-viewer` goes to `/general/markdown-viewer`.
- The General category hub (`/general`) lists it.
- Page title metadata: **Markdown Viewer | Tools**. The on-page title is **Markdown Viewer**.

## Sub-apps, tabs, and modes

- **Editor** and **Preview** are the two panels of the page. On a phone they are switched with two tabs (**Editor** and **Preview**). On a desktop (from the `lg` width) both sit side by side. The catalogue calls them **Edit** and **Preview**; the on-screen tab label is **Editor**.
- **Sections** is a list inside the Preview panel. It is not a separate mode. It shows only when the document has headings.
- There are no separate addresses for these parts.

## Access

- The page sits in the `(authenticated)` route group. The layout checks sign-in (`validateIdentity`) and account readiness (`requireAccountReady`).
- The page server component reads the signed-in identity (`getCurrentIdentity`) and passes only the username to the browser, where it is used to separate the saved text of different people who share one browser.
- No server action or data file is used by the text itself.

## Exits and outcomes

- **Copy:** copies the text (edited or not) to the clipboard.
- **Download:** saves the text as a `.md` file. The name is **document.md**, or the opened file's name with a `.md` ending.
- **Open file:** replaces the text with a file from the device. Asks first when there is text to lose.
- **Sample:** replaces the text with a sample document. Asks first when there is text to lose.
- **Clear:** empties the text. Asks first.
- **Show the sample document:** shown in the empty preview; replaces the text with the sample.
- **Leave the page:** the text stays in this browser and comes back on the next visit.
- **Outcomes:**
  - A formatted preview, with the Sections list.
  - An empty preview hint: **Type or paste Markdown, or open a .md file, to read it formatted here. For example:**.
  - A warning in the editor when the browser will not save (**Not saved in this browser**).

## Index

- `architecture.md`: parts, the browser-only design, and the speech button.
- `flow.md`: steps and the page specification.
- `design.md`: layout, patterns, colour roles, and interaction rules.
- `data.md`: the browser-saved text, the file names, and the lack of server data.
- `requirements.md`: numbered requirements with status.
- Architecture of the whole webui: `../../../webui/architecture.md`.

## Open questions

- The Listen control under the preview reads the document aloud. When server voice is set up, the text is sent to the app's speech route. Whether the control is visible at every width was read from code, not run.
- The storage key includes the signed-in username. Its behaviour for a second person on the same browser was read from code, not run with two accounts.
- The phone tabs, the dropdown menu and the Sections popover were not run in a browser; checked by reading the code.
- The sample document contains a table, which renders when the app runs; the table was not checked in a browser.

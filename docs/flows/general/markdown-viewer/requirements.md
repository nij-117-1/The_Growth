# Markdown Viewer: requirements

Status key: Built (code does it and the check was read), Partial, Not built, Unknown.

## Functional

- **MARKDOWN-VIEWER-FR-01** Built. A person can write or paste Markdown and see it formatted in the preview, as they type.
  - Acceptance: typing `# Title` in the editor shows a heading in the preview without a reload.
  - Source: `webui/src/features/utilities/markdown-viewer/components/pages/MarkdownViewerPage.tsx` (`updateContent`, preview).
- **MARKDOWN-VIEWER-FR-02** Built. The preview supports GitHub-style Markdown: tables, task lists and strikethrough.
  - Acceptance: a pipe table and a `- [x]` item render as a table and a checked item.
  - Source: `webui/src/components/ui/markdown-content.tsx` (`remark-gfm`).
- **MARKDOWN-VIEWER-FR-03** Built. Maths in `$...$` and `$$...$$` is shown as formatted maths, on by default.
  - Acceptance: an inline formula renders with KaTeX rather than as raw text.
  - Source: `webui/src/components/ui/markdown-content.tsx` (`enableMath` default true, `rehype-katex`).
- **MARKDOWN-VIEWER-FR-04** Built. The text is saved in this browser on every change, and the page says whether the save worked.
  - Acceptance: after typing, **Saved in this browser** shows; with storage refused, **Not saved in this browser** shows in red.
  - Source: `MarkdownViewerPage.tsx` (`updateContent`, `saveStatus`).
- **MARKDOWN-VIEWER-FR-05** Built. The saved text comes back on the next visit, for the same signed-in person in the same browser.
  - Acceptance: after a reload, the editor holds the same text.
  - Source: `MarkdownViewerPage.tsx` (`storageKey`, hydration effect); `page.tsx` (`owner`).
- **MARKDOWN-VIEWER-FR-06** Built. A `.md`, `.markdown` or `.txt` file can be opened from the device, and the text replaces the editor.
  - Acceptance: choosing a file shows **Loaded <name>**; the editor shows the file text.
  - Source: `MarkdownViewerPage.tsx` (`handleFileChange`); the file input's `accept` list.
- **MARKDOWN-VIEWER-FR-07** Built. Opening a file, the sample and clearing ask first when the editor holds text.
  - Acceptance: with text in the editor, **Open file** shows the dialog **Replace your text with this file?** with **Keep my text**.
  - Source: `MarkdownViewerPage.tsx` (`confirm`, `AlertDialog`).
- **MARKDOWN-VIEWER-FR-08** Built. Copy puts the whole text on the clipboard.
  - Acceptance: **Copy** shows **Markdown copied to clipboard**; an empty editor shows **Nothing to copy yet. Write something first.**
  - Source: `MarkdownViewerPage.tsx` (`handleCopy`).
- **MARKDOWN-VIEWER-FR-09** Built. Download saves the text as a Markdown file.
  - Acceptance: **Download** saves `document.md` (or the opened file's name with `.md`) and shows **Downloaded <name>**.
  - Source: `MarkdownViewerPage.tsx` (`handleDownload`).
- **MARKDOWN-VIEWER-FR-10** Built. The **Sections** list jumps to any heading of the preview.
  - Acceptance: choosing a section scrolls the preview to that heading and closes the list.
  - Source: `lib/preview.ts` (`outlineFromMarkdown`); `MarkdownViewerPage.tsx` (`jumpToSection`).
- **MARKDOWN-VIEWER-FR-11** Built. An in-page link such as `#setup` scrolls to the matching heading.
  - Acceptance: clicking `[Setup](#setup)` scrolls to a heading named Setup.
  - Source: `lib/preview.ts` (`findAnchorTarget`, `slugify`); `MarkdownViewerPage.tsx` (`handlePreviewClick`).
- **MARKDOWN-VIEWER-FR-12** Built. A YAML front-matter block at the top is shown as a code block, not as a rule and a heading.
  - Acceptance: a `---` block at the start shows as a yaml code block in the preview.
  - Source: `lib/preview.ts` (`frontMatterAsCode`).
- **MARKDOWN-VIEWER-FR-13** Built. A `#` heading in the document is shown at second-heading level in the preview, so the page keeps one top-level heading.
  - Acceptance: `# Title` in the source renders with the h2 element in the preview.
  - Source: `MarkdownViewerPage.tsx` (`previewComponents`).
- **MARKDOWN-VIEWER-FR-14** Built. The app does not call an AI model and does not upload the text.
  - Acceptance: no request carries the text, except the optional speech route when server voice is set up (see FR-15).
  - Source: `MarkdownViewerPage.tsx` (no server action); `architecture.md`.
- **MARKDOWN-VIEWER-FR-15** Partial. The text can be read aloud with the **Listen** control. With server voice set up, the passages are sent to the app's speech route.
  - Acceptance: with server voice off, the browser voice reads and nothing is sent; with it on, `POST /api/voice/speak` is called.
  - Source: `webui/src/components/ui/markdown-content.tsx` (`ListenButton`); `webui/src/features/voice/lib/speaker.ts`.
  - Why Partial: the reading path was read from code; the speech call was not run.
- **MARKDOWN-VIEWER-FR-16** Built. Raw HTML in the document is not rendered as HTML, and a script tag does not run.
  - Acceptance: a `<script>` tag in the text does not run in the preview. How it is shown (escaped or dropped) was not run.
  - Source: `webui/src/components/ui/markdown-content.tsx` (no raw-HTML plugin is imported).
- **MARKDOWN-VIEWER-FR-17** Built. The page is reachable only when signed in.
  - Acceptance: a signed-out visit is sent away by the `(authenticated)` layout; the page reads the identity on the server.
  - Source: `webui/src/app/(authenticated)/layout.tsx`; `page.tsx` (`getCurrentIdentity`).

## Non-functional

- **MARKDOWN-VIEWER-NFR-01** Built. Touch targets are at least 44px on phones; the editor text is 16px on phones.
  - Acceptance: tabs and list rows carry `h-11`; the editor is `text-base` below `lg`.
  - Source: `MarkdownViewerPage.tsx`; `webui/src/app/(authenticated)/general/layout.tsx`.
- **MARKDOWN-VIEWER-NFR-02** Built. Language: the interface text is English.
  - Acceptance: visible strings are English.
  - Source: `MarkdownViewerPage.tsx`.
- **MARKDOWN-VIEWER-NFR-03** Built. Privacy: the document is kept in this browser only and is not in the app data folder.
  - Acceptance: no write of the text to `DATA_DIR`; the only store is local storage under the key in `data.md`.
  - Source: `MarkdownViewerPage.tsx` (`localStorage`).
- **MARKDOWN-VIEWER-NFR-04** Unknown. The browser's storage limit for the text is not set in the code; a very large document may fail to save.
  - Acceptance: a test with a document near the browser limit. Not run.
  - Source: none beyond the save failure path in `updateContent`.

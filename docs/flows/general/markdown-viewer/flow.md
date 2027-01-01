# Markdown Viewer: flow

## Steps

1. **Open the page** at `/general/markdown-viewer`.
   - If text was saved in this browser before, it comes back. Otherwise the sample document loads in the editor.
   - Until the page has loaded the text, the preview shows **Loading your document…**.
2. **Write or paste** Markdown in the editor (placeholder **Write your Markdown here…**). Each change is saved in this browser at once. The status beside the word count reads **Saved in this browser**.
   - Branch: if the browser refuses to save, the status reads **Not saved in this browser** (in red) and a message appears: **Could not save in this browser. Copy or download your text to keep it.**
3. **Read the preview.** On a phone, press the **Preview** tab. On a desktop both panels show side by side.
   - Branch: with no text, the preview shows the hint and a button **Show the sample document**.
4. **Jump to a section** (optional): press **Sections (<n>)** and choose a heading. The list closes and the preview scrolls to that heading.
5. **Open a file** (optional): press **Open file** (on a phone, **Open**) and choose a `.md`, `.markdown` or `.txt` file.
   - Branch: if the editor has text that is not the sample, a dialog asks **Replace your text with this file?** with **Keep my text** and **Replace**.
   - Branch: a file that cannot be read shows **Could not read file**.
6. **Copy or download** (optional): **Copy** puts the text on the clipboard. **Download** saves it as `document.md` (or the opened file's name with `.md`).
7. **Replace or clear** (optional): **Sample** replaces the text with the sample (after a dialog). **Clear** removes the text (after a dialog).
   - The dialog text is **Your current text will be removed. Download or copy it first if you want to keep it.** Its buttons are **Keep my text** and **Replace** (or **Clear** for the clear dialog).

## Page: Markdown Viewer

### Identity

- Route: `/general/markdown-viewer`.
- Source: `webui/src/app/(authenticated)/general/markdown-viewer/page.tsx` (server component; reads the identity and renders the client page).
- Route group: `(authenticated)`. The real URL is `/general/markdown-viewer`.
- Component: `webui/src/features/utilities/markdown-viewer/components/pages/MarkdownViewerPage.tsx` (client).

### Purpose

Write, open, copy and download Markdown, and see it formatted, without sending it anywhere.

### Layout regions

1. Header: the title, the one-line description, and (from `lg` up) the toolbar with **Open file**, **Download**, **Copy**, **Sample**, **Clear**.
2. Phone row (below `lg`): the **Editor** / **Preview** tabs, **Open**, and a menu button.
3. Editor panel: a heading **Editor** (from `lg`), the word and character count with the save status, and the text area.
4. Preview panel: a heading **Preview** (from `lg`), the **Sections** list (when headings exist), and the formatted document or the empty hint.
5. Confirmation dialog (shown when needed).

### On-screen text

Header (`MarkdownViewerPage.tsx`):

- Title **Markdown Viewer**.
- Description **Read a Markdown file properly formatted, or write one and check how it looks. Your document stays in this browser.**
- Toolbar group aria-label **Document actions**. Buttons **Open file**, **Download**, **Copy**, **Sample**, **Clear**.
- The file input aria-label **Open a Markdown file**.

Phone row:

- Tab list aria-label **Editor or preview**. Tabs **Editor** and **Preview**.
- Button **Open** (aria-label **Open file**).
- Menu button aria-label **More document actions**. Menu items **Copy**, **Download**, **Sample**, **Clear**.

Editor:

- Heading **Editor** (desktop only). Word and character count: `<n> words · <n> chars`.
- Save status: **Saved in this browser** or **Not saved in this browser**.
- Text area aria-label **Markdown source**; placeholder **Write your Markdown here…**.

Preview:

- Heading **Preview** (desktop only).
- Sections control: **Sections** with a count `(<n>)`; list aria-label **Sections in this document**.
- Region aria-label **Preview**; rendered document aria-label **Rendered document**.
- Loading text **Loading your document…**.
- Empty hint **Type or paste Markdown, or open a .md file, to read it formatted here. For example:**, followed by a small example block with the lines `## Trip plan`, `- [x] Book train` and `- [ ] Pack **charger**`, and the button **Show the sample document**.

Dialog (`MarkdownViewerPage.tsx`, `AlertDialog`):

- Titles: **Clear the document?**; **Replace your text with this file?**; **Replace with the sample?**.
- Text **Your current text will be removed. Download or copy it first if you want to keep it.**
- Buttons **Keep my text** (cancel); **Clear** (for clear, destructive) or **Replace**.

Messages (toasts):

- **Markdown copied to clipboard**; **Could not copy to clipboard**.
- **Nothing to copy yet. Write something first.**; **Nothing to download yet. Write something first.**
- **Downloaded <file name>**; **Could not download file**.
- **Loaded <file name>**; **Could not read file**.
- **Replaced with the sample document**.
- **Could not save in this browser. Copy or download your text to keep it.**

### States

- **Empty:** the sample loads on the first visit. After the text is cleared, the preview shows the hint and the **Show the sample document** button.
- **Loading:** **Loading your document…** in the preview until the saved text is read. The editor is read-only until then.
- **Error:** a save failure shows **Not saved in this browser** in red beside the count, and a toast. The text stays on the screen.
- **Success:** the formatted preview, the Sections list, and **Saved in this browser**.

### Actions

- **Open file / Open:** chooses a file; the text is replaced after a dialog if there is text to keep. No upload.
- **Download:** saves the text as a file. No dialog.
- **Copy:** copies to the clipboard. No dialog.
- **Sample:** replaces the text (dialog first, unless the text is empty or is the sample).
- **Clear:** empties the text (dialog first, unless the text is empty or is the sample).
- **Sections item:** scrolls the preview to that heading and closes the list.
- **Listen** (under the preview, shared control): reads the preview text aloud. See `architecture.md`.
- **Link inside the preview** (for example `[Setup](#setup)`): scrolls to the matching heading, found by its text.

### Data on this page

See `data.md`.

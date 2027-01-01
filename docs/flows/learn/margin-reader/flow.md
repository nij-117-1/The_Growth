# Margin Reader: flow

## Page order

1. The learner opens `/learn/reader` (the library).
   - Branch: no subject chosen. The library says "Choose a subject on Learn", and **Add PDF** is not available.
   - Branch: the library is empty. "Your library is empty" is shown, with **Add PDF**.
2. The learner adds a PDF with **Add PDF** (the file picker).
   - Branch: not a PDF, too large, or no connection. A plain message is shown (see the flow below).
3. The learner opens a document. The browser goes to `/learn/reader/<id>`.
4. The reader shows the page at the saved position ("Continue" resumes it).
5. The learner marks the page with the tool bar (read, pen, eraser, note), searches, reads the contents, or asks a question in the Ask tab.
6. The learner goes back with **Back to library**, or downloads the PDF from the menu.

## Page: Margin library (`/learn/reader`)

### Identity

- Route: `/learn/reader`
- Source: `webui/src/app/(authenticated)/learn/reader/page.tsx` (server component) renders `webui/src/features/reader/components/LibraryView.tsx` (client).
- Route group `(authenticated)` is removed from the URL.

### Purpose

Show the learner's PDFs for the current subject, and let them pick one up where they left off.

### Layout regions

1. Page header: title and one line of text.
2. Continue card (the last document opened), shown above the library.
3. Search box and Starred filter (when there are documents).
4. Document grid or flat list (flat list while searching or when filtering by Starred).
5. Add PDF control and upload progress.

### On-screen text

- Title: "Margin" (heading, page title and browser title).
- Header line: "Read, mark up, and pick up where you left off."
- Search box: aria label "Search your library", placeholder "Search your library".
- Continue card: heading "Continue reading". Status text: "Last document, finished" or "Continue reading" (in progress). Button: "Continue" (in progress) or "Read again" (finished).
- Grid heading: "Library" (shown when there is a Continue card).
- Per document: "Not opened yet", or "Page N of M" once opened (M only when the page count is known).
- Document menu: "Rename", "Delete".
- Rename dialog: title "Rename"; description "Only the name in your library changes."; field aria label "Title"; button "Save".
- Delete dialog: title `Delete “<document title>”?`; description "The PDF and its N marks are removed for good. This cannot be undone."; buttons "Keep it" and "Delete".
- Empty library: heading "Your library is empty"; button "Add PDF"; link "Choose a subject on Learn" when no subject is set.
- No match: "Nothing matches. Clear the search or the Starred filter."
- Upload: "No connection. Please try again." when the connection fails. Sending: a progress state (text not fully read).
- Upload errors from the server: "Send a PDF file.", "That file is not a PDF.", "Choose a master subject on Learn before adding a PDF.", "PDFs must be N MB or smaller.", "Upload failed. Please try again."

### States

- **Empty:** "Your library is empty" with Add PDF.
- **Loading:** the page loads on the server; the upload shows progress.
- **Error:** the upload error message above. The library keeps its other documents.
- **Success:** the new document appears in the library.

### Actions

- **Add PDF:** opens the file picker and uploads one PDF. Undo: Delete.
- **Continue / Read again:** opens the reader at the saved page.
- **Rename:** opens the Rename dialog; **Save** changes the title in the library only.
- **Delete:** opens the confirm dialog; **Delete** removes the document and its marks. **Keep it** cancels.
- **Star:** toggles the starred state (the button label was not read).

## Page: Margin document (`/learn/reader/[id]`)

### Identity

- Route: `/learn/reader/[id]`
- Source: `webui/src/app/(authenticated)/learn/reader/[id]/page.tsx` (server component) renders `webui/src/features/reader/components/ReaderView.tsx` (client).

### Purpose

Read one PDF, mark it up, search it, and ask about it.

### Layout regions

1. Top bar: **Back to library**, the document title, the tool bar, the zoom buttons, and the Download menu.
2. Page area: the PDF pages with marks drawn on top; a card for notes.
3. Side panel (sheet on small screens): tabs Contents, Marks (N), Search, Ask.
4. Bottom tool bar: the tools read, pen, eraser, note, and the colour choice for pen and marks.

### On-screen text

- Back button: aria label "Back to library".
- Tool buttons: aria labels "Highlight", "Underline", "Strikethrough", "Comment", "Copy text", "Ask about this PDF", "Highlight and comment", "Undo", "Zoom in", "Zoom out", "Fit page to width", "Pen colour", "Tools", "Contents and marks", "Document pages", "Download", "Search in document", "Selected text".
- Tool hints (tap effect): read: "Select text to highlight, underline, ask about it, or copy it." pen: "Draw on the page. Pick a colour above." eraser: "Tap a drawing or a mark to remove it." note: "Tap the page where you want a note."
- Search tab: label "Search"; field placeholder "Search in this PDF"; failure "Search failed. Please try again."
- Marks tab: label "Marks (N)". The mark editor (a sheet) has the comment placeholder "What do you want to remember?" and a button "Done".
- Ask tab:
  - "How to answer": "Quick" and "Deep".
  - "What to read": "This page", "This chapter" (disabled with the title "This PDF has no table of contents" when there is no contents), "Whole book".
  - Checkbox: "Also search the web (words from your question leave this app)" (Deep mode only).
  - Checkbox: "Include page picture (for diagrams, tables, formulas)" (Deep mode, or This page).
  - Question box: aria label "Your question", placeholder "Ask a question", maximum 2000 characters.
  - Buttons: aria labels "Send question", "Stop", "Remove selected text"; "New chat".
  - Empty text: "Ask about what you are reading, or select text on a page and tap Ask. Only the pages needed are sent to your AI model."
  - Answer note: "Answered by {model}".
- Download menu: "Download with annotations", "Download flattened", "Download original". Errors: "Download failed."; "Preparing your PDF..." while it builds.
- Save-progress failure for marks: "Your latest marks are not saved yet. Try again when they are."

### States

- **Loading:** the PDF loads; the page shows loading while pdf.js opens the file.
- **Error:** the ask route's messages ("Send JSON.", "That question could not be read. It may be too long.", "This document no longer exists.") or the AI settings message; the question text is kept.
- **Success:** marks show on the page; answers show in the chat with "Answered by {model}".

### Actions

- **Tool buttons (read, pen, eraser, note):** change what a tap does on the page.
- **Highlight, Underline, Strikethrough:** mark the selected text in a colour from MARK_COLORS (yellow, green, blue, pink).
- **Comment / Highlight and comment:** adds a text note to a mark.
- **Ask about this PDF (from a selection):** asks about the selected text (the selection is kept as a quote in the Ask tab).
- **Copy text:** copies the selected text.
- **Save this word (from a selection of 80 characters or less):** opens a box with the fields "What it means" and "What it means, in your words", and the button "Save". Failure: "Could not save the word. Try again." The word goes to My Words.
- **Undo:** undoes the last mark change.
- **Eraser:** tap a mark to remove it.
- **Search in document, Contents, Marks:** move the view.
- **Send question:** asks the AI model; **Stop** stops the answer; **New chat** clears the chat for this document.
- **Download:** the three download items above.
- **Back to library:** returns to `/learn/reader`.

### Data on this page

See [data.md](data.md).

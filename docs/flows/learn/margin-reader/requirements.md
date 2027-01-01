# Margin Reader: requirements

Status key: Built, Partial, Not built, Unknown. Source paths are under `webui/src/`.

## Functional requirements

- **MARGIN-FR-01 (Built):** The learner can add a PDF to the library for the current subject.
  - Acceptance: uploading a `.pdf` file shows it in the library; uploading a non-PDF shows "That file is not a PDF."
  - Source: `app/api/reader/documents/route.ts`, `features/reader/lib/store.ts`.
- **MARGIN-FR-02 (Built):** Upload needs a chosen subject.
  - Acceptance: with no subject chosen, the library shows "Choose a subject on Learn" and uploading gives "Choose a master subject on Learn before adding a PDF."
  - Source: `features/reader/lib/store.ts`, `components/LibraryView.tsx`.
- **MARGIN-FR-03 (Built):** A PDF above the size limit is refused.
  - Acceptance: a file above the limit shows "PDFs must be N MB or smaller." (N from `READER_MAX_MB`, 100 by default.)
  - Source: `features/reader/lib/store.ts`.
- **MARGIN-FR-04 (Built):** The library can be searched and filtered to starred documents.
  - Acceptance: typing in "Search your library" narrows the list; no match shows "Nothing matches. Clear the search or the Starred filter."
  - Source: `components/LibraryView.tsx`.
- **MARGIN-FR-05 (Built):** A document can be renamed, in the library only.
  - Acceptance: the Rename dialog says "Only the name in your library changes."; the file is unchanged.
  - Source: `components/LibraryView.tsx`, `actions/reader.ts`.
- **MARGIN-FR-06 (Built):** Deleting a document needs a confirm and removes the PDF and its marks.
  - Acceptance: the dialog says "This cannot be undone."; **Keep it** cancels.
  - Source: `components/LibraryView.tsx`, `actions/reader.ts`, `features/reader/lib/store.ts`.
- **MARGIN-FR-07 (Built):** The reading position is saved and the library shows "Continue reading".
  - Acceptance: reopening a document returns to the saved page; the Continue card shows it.
  - Source: `actions/reader.ts` (`saveProgress`), `components/ReaderView.tsx`, `components/LibraryView.tsx`.
- **MARGIN-FR-08 (Built):** Marks (highlight, underline, strike-through, pen, note) are saved per document.
  - Acceptance: a highlight is still there after a reload; the Marks tab shows "Marks (N)".
  - Source: `types.ts`, `actions/reader.ts` (`saveMarks`), `components/useMarks.ts`.
- **MARGIN-FR-09 (Built):** The document can be searched in the Search tab.
  - Acceptance: typing in "Search in this PDF" lists matches; a failure shows "Search failed. Please try again."
  - Source: `components/ReaderPanel.tsx`, `lib/text-index.ts`.
- **MARGIN-FR-10 (Built):** Questions about the page, the chapter, or the whole book are answered with the AI model, with Quick or Deep mode.
  - Acceptance: the Ask tab sends a question and shows the answer with "Answered by {model}".
  - Source: `components/AskTab.tsx`, `components/useAsk.ts`, `app/api/reader/documents/[id]/ask/route.ts`, `lib/ask.ts`.
- **MARGIN-FR-11 (Built):** Web search for an answer is off unless the learner turns it on.
  - Acceptance: the box "Also search the web (words from your question leave this app)" is unchecked by default.
  - Source: `components/useAsk.ts` ("Web search is off unless the reader turns it on").
- **MARGIN-FR-12 (Built):** The document can be downloaded with or without the marks.
  - Acceptance: the menu shows "Download with annotations", "Download flattened", and "Download original".
  - Source: `components/DownloadItems.tsx`, `app/api/reader/documents/[id]/export/route.ts`.
- **MARGIN-FR-13 (Built):** A word selected on the page can be saved to the learner's word list.
  - Acceptance: a selection of 80 characters or less shows "Save this word"; the word is added to My Words.
  - Source: `components/SaveWord.tsx`, `actions/words.ts`.

## Non-functional requirements

- **MARGIN-NFR-01 (Built):** Documents from another subject are not shown.
  - Acceptance: opening a document from another subject gives a "not found" page.
  - Source: `app/(authenticated)/learn/reader/[id]/page.tsx`.
- **MARGIN-NFR-02 (Built):** Every route and action checks the signed-in user.
  - Acceptance: the API routes and actions call the identity check.
  - Source: `features/reader/lib/store.ts` (`currentReader`), `actions/reader.ts`.
- **MARGIN-NFR-03 (Built):** Mark and text fields are limited in size (text 5,000 characters, up to 300 boxes per mark, 8,000 pen points).
  - Acceptance: the schema rejects larger values.
  - Source: `features/reader/types.ts`.
- **MARGIN-NFR-04 (Unknown):** Retention of the PDF, marks, and AI answers.
  - Acceptance: a written retention rule exists. Not found in the code read.
- **MARGIN-NFR-05 (Unknown):** Touch, zoom gesture, and screen-reader behaviour.
  - Acceptance: manual tests on a phone and with a screen reader. Not run.

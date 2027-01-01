# Margin Reader

Margin Reader ("Margin") is a PDF reader. The learner keeps PDFs in a library, reads them in the browser, marks them up (highlights, underlines, strike-throughs, pen strokes, and notes), searches them, and asks questions about them with the AI model.

## Summary

- **Library** (`/learn/reader`): the list of the learner's PDFs for the current master subject, with a "Continue reading" card, a search box, a Starred filter, and an **Add PDF** button.
- **Reader** (`/learn/reader/[id]`): the full-screen document view, with the page, a tool bar for marks, and a side panel with four tabs: Contents, Marks, Search, and Ask.
- Marks, the reading position, and the PDF file are kept on the server in the learner's data folder (see [data.md](data.md)).
- Words can be saved from a selection into the learner's word list, which belongs to the language apps (see [Word list](../../language/my-words/README.md)).

## Where it is reached

- Navigation: the Learn category, listed as **Margin Reader** in [docs/APP_CATALOGUE.md](../../../APP_CATALOGUE.md) under "Learn (15)". The catalogue route is `/learn/reader`.
- URLs:
  - `/learn/reader`: the library (page file `webui/src/app/(authenticated)/learn/reader/page.tsx`).
  - `/learn/reader/[id]`: one document (page file `webui/src/app/(authenticated)/learn/reader/[id]/page.tsx`). The `id` is the document's id.
- Redirects from old addresses: none found in the code read.
- The empty library, when no subject is chosen, links to `/learn` with the text "Choose a subject on Learn".

## Sub-apps, tabs, and modes

- **Contents** (side panel tab): the document's chapter list. Shares the parent's data (the document).
- **Marks** (side panel tab, label "Marks (N)" where N is the count): the list of highlights, notes, and drawings. Shares the document's marks.
- **Search** (side panel tab): searches the text of this PDF. Label: "Search"; field placeholder "Search in this PDF".
- **Ask** (side panel tab): questions to the AI model about the page, the chapter, or the whole book. Has Quick and Deep modes and a web search option. Shares the document. Where its chat is kept was not checked.
- **Tools in the reader** (not tabs): read (select text), pen, eraser, and note, chosen from the tool bar.

## Access

- The Learn layout calls `validateIdentity` before any page renders.
- The library page and the reader page call `validateIdentity` and read the learner's current master subject. A document from another subject is not shown: the reader page calls `notFound()` for it.
- Every API route for documents (`/api/reader/documents/...`) and every server action in `webui/src/features/reader/actions/reader.ts` checks the signed-in user.

## Exits and outcomes

- **Back to library** (reader top bar, `aria-label="Back to library"`): returns to `/learn/reader`.
- **Download** (reader menu): downloads the PDF, with or without the marks. Items: "Download with annotations", "Download flattened", "Download original".
- **Save this word** (from a short text selection of 80 characters or less) saves the word and its meaning to **My Words** at `/linguistic/words` (see [flow.md](flow.md)).
- **Delete** in the library removes the PDF and its marks for good.

## Open questions

- The side panel and the reader's touch gestures were read from the source only; they were not run on a phone.
- The pdf rendering (the `pdfjs` route at `/api/reader/pdfjs/[...path]`) was not read in full.
- The size limit is set by the `READER_MAX_MB` environment variable (default 100 megabytes in code). Only the name and default are recorded here.
- The library's Starred filter button label was not read; the empty-state text "Nothing matches. Clear the search or the Starred filter." was.

## Index

- [architecture.md](architecture.md): the parts, the server and browser split, and the request path.
- [flow.md](flow.md): the library and the reader, their states, and their actions.
- [design.md](design.md): layout on desktop and phone, patterns, colour roles, and rules.
- [data.md](data.md): the library index, the PDF file, the marks, the text cache, and the fields.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.
- Architecture of the whole webui: [../../../webui/architecture.md](../../../webui/architecture.md).

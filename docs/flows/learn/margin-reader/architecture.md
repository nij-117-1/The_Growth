# Margin Reader: architecture

## The parts

- **Library page** (`webui/src/app/(authenticated)/learn/reader/page.tsx`, server component): reads the signed-in user, the master subject, and the list of documents in that subject; renders the library.
- **Reader page** (`webui/src/app/(authenticated)/learn/reader/[id]/page.tsx`, server component): loads one document and its marks; calls `notFound()` if the document is missing or belongs to another subject.
- **Library view** (`webui/src/features/reader/components/LibraryView.tsx`, client): search, Starred filter, the Continue card, the document grid, upload, rename, and delete.
- **Reader view** (`features/reader/components/ReaderView.tsx`, client): the full-screen reader. It lays out pages by calculation, draws only the pages near the screen, and keeps a chosen point on the page steady when the layout changes (resume, zoom, and rotation).
- **Side panel** (`components/ReaderPanel.tsx`): the four tabs: Contents, Marks, Search, Ask.
- **Ask tab and ask hook** (`components/AskTab.tsx`, `components/useAsk.ts`): the question box, the mode and scope choices, and the streamed answer.
- **Marks** (`components/PageMarks.tsx`, `components/useMarks.ts`): drawing the marks on the page, capturing new ones, and saving them.
- **Page drawing** (`components/PdfPage.tsx`, `lib/pdf-engine.ts`): draws one PDF page with pdf.js.
- **Geometry and selection** (`lib/geometry.ts`, `lib/selection.ts`, `lib/text-index.ts`): page layout, mark positions, and text selection.
- **Ask logic** (`lib/ask.ts`, `lib/agent.ts`, `lib/continue.ts`, `lib/page-content.ts`): chooses which pages and chapters to send, builds the prompt, and runs the answer.
- **Web search for Ask** (`lib/web.ts`): uses the shared web search module when the checkbox is on.
- **Export** (`lib/export.ts`, `components/DownloadItems.tsx`): writes the PDF with or without marks.
- **Store** (`lib/store.ts`): reads and writes the library index, the PDF file, the marks, and the text cache.
- **Server actions** (`actions/reader.ts`): rename, star, delete, save progress, save marks. **Word action** (`actions/words.ts`, `saveReaderWordAction`): saves a word to the word list.
- **API routes**: `app/api/reader/documents/route.ts` (upload and list), `.../[id]/file/route.ts` (send the PDF), `.../[id]/export/route.ts` (export), `.../[id]/ask/route.ts` (answer a question), `app/api/reader/pdfjs/[...path]/route.ts` (pdf.js assets).
- **Shared types and schemas** (`types.ts`): marks, document details, progress, and the limits.

## Server and browser split

- The browser draws the pages, captures the marks, and shows the answers. It does not read the data folder.
- The server stores the PDF, the index, the marks, and the text cache, and checks every request against the signed-in user.
- The AI call for Ask runs on the server route. The browser sends the question, the scope, the mode, and the chosen flags; it receives the answer as a stream of events.
- Why it matters: the PDF and the marks stay in the learner's data folder; the AI key stays on the server.

## Request path

```
Upload (browser, XHR with Content-Type application/pdf)
  → POST /api/reader/documents
    → addDocument (check the subject, check the size, check the %PDF- header, save file and index)

Open a document
  → reader page (server): getDocument + scope check
  → ReaderView (browser): loads /api/reader/documents/<id>/file
  → saveProgress (server action) as the page changes
  → saveMarks (server action) as marks change

Ask
  → POST /api/reader/documents/<id>/ask
    → check the document exists
    → getLlmForCurrentUser (default and light tiers)
    → choose pages or chapters for the scope
    → optional web search (when the checkbox is on)
    → stream the answer events back to the browser
```

## Connections to other apps

- **Word list** (`features/linguistic/words`): **Save word** adds the selected word and its meaning to the learner's words, in the chosen language pair. The language pair comes from `features/linguistic/language-profiles`. See [the my-words flow](../../language/my-words/README.md).
- **Master subject** (`features/master-subject`): the library and each document are tied to one subject.
- Margin does not read Study Plan or any other Learn records.

## AI and external calls

- **AI model (the signed-in user's model)**: sent: the question, the text of the chosen pages or chapter (and the page picture when the picture box is on), and the chosen mode. Returned: an answer, streamed as events; the chat shows "Answered by {model}" under each answer. The answer display has a code comment: "No pictures: text in a PDF could make the model link to a tracking image." so model answers are shown without images.
- **Web search (optional, off by default)**: when "Also search the web (words from your question leave this app)" is on, the question's words are sent to the shared web search module, which uses the search server named by `SEARXNG_API_URL`. The person is told so by the label itself.
- **Failure**: an AI that is not configured returns an error message from the AI settings module. The ask route returns "That question could not be read. It may be too long." for a bad request, and "This document no longer exists." when the document is gone.
- **eu-compliance-review applies**: the PDF, the marks, the questions, and the answers are personal content; the page text and pictures leave the app for the AI model, and words may leave for web search.

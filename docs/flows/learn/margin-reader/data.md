# Margin Reader: data

Location: the learner's data folder. The code uses `USER_DATA_DIR` when it is set; otherwise the `user-data` folder under `DATA_DIR`. Each learner has a folder named by their username, and Margin keeps its files in a `reader` folder inside it (`features/reader/lib/store.ts`).

## Records the app reads or writes

- **Library index**
  - Storage: `<user data>/<username>/reader/index.json`.
  - Owner key: the signed-in username, set by the server from the session.
  - Write frequency: on upload, rename, star, delete, and each reading-position save.
  - Contents: the list of document records (see the fields below).
- **PDF file**
  - Storage: `<user data>/<username>/reader/files/<document id>.pdf`.
  - Write frequency: once on upload; removed on delete.
- **Marks**
  - Storage: `<user data>/<username>/reader/marks/<document id>.json`.
  - Write frequency: each mark added, changed, or erased (saved by operation).
- **Text cache**
  - Storage: `<user data>/<username>/reader/text/<document id>.json`.
  - Write frequency: rebuilt from the PDF when missing (the store's comment); used for questions.
- **Browser-only state**: none of its own beyond the normal page state.

## Fields of a document (`DocMeta`, `types.ts`)

- **id**: text, a UUID. Set by the server on upload.
- **title**: text, 1 to 200 characters after trimming (`TitleSchema`). Set by the upload request; changed by the person in Rename. The default title from the upload was not read.
- **size**: number, the file size in bytes. Set by the server on upload.
- **pages**: number or empty. Empty until the document has been opened once. Set when the document is opened (the exact write was not read).
- **starred**: true or false, false at upload. Set by the person (star action).
- **createdAt**: number, milliseconds from `Date.now()` at upload. Set by the server.
- **openedAt**: number or empty; empty at upload. Set when opened.
- **page**: number, starts at 1. The last page read. Set by the reader as the person moves.
- **offset**: number from 0 to 1, starts at 0. How far down that page the person is. Set by the reader.
- **markCount**: number, starts at 0. Set by the server to the number of marks each time the marks are saved.
- **masterSubjectId**: text or empty. The subject the document belongs to. Set by the server from the current subject.

## Fields of a mark (`MarkSchema`)

- **id**: UUID.
- **page**: whole number from 1 to 20,000.
- **kind**: `highlight`, `underline`, `strike`, `ink` (pen stroke), or `note`.
- **color**: `yellow`, `green`, `blue`, or `pink`.
- **rects**: up to 300 boxes. Each box has x, y, w, and h from 0 to 1 (fractions of the page). Text marks have one box per line; notes have one zero-size box at the pin.
- **points**: up to 8,000 numbers from 0 to 1, as x0, y0, x1, y1 pairs for pen strokes.
- **text**: up to 5,000 characters; the selected text.
- **comment**: up to 5,000 characters; the note the person wrote.
- **createdAt**: whole number of milliseconds, zero or more.

## Fields of the reading position (`ProgressSchema`)

- **page**: whole number from 1 to 20,000.
- **offset**: number from 0 to 1.
- **pages**: whole number from 1 to 20,000 (the page count).

## Example (made-up values, labelled Example)

Example library entry (shape):

```
{
  "id": "00000000-0000-4000-8000-000000000001",
  "title": "Example course notes",
  "size": 1048576,
  "pages": 120,
  "starred": false,
  "createdAt": 1767225600000,
  "openedAt": 1767229200000,
  "page": 12,
  "offset": 0.4,
  "markCount": 3,
  "masterSubjectId": "example-subject"
}
```

Example mark (shape):

```
{
  "id": "00000000-0000-4000-8000-000000000002",
  "page": 12,
  "kind": "highlight",
  "color": "yellow",
  "rects": [ { "x": 0.1, "y": 0.2, "w": 0.6, "h": 0.02 } ],
  "points": [],
  "text": "Example highlighted sentence.",
  "comment": "",
  "createdAt": 1767229300000
}
```

## Lifecycle

- **Created:** on upload (index entry and file); the marks file is created on the first mark.
- **Changed:** rename, star, reading position, and each mark.
- **Deleted:** Delete removes the PDF file, the marks file, and the text cache file for that document (`removeDocument` in `features/reader/lib/store.ts`); the library entry is removed with it.
- **Exported:** Download writes a PDF for the person (annotated, flattened, or the original). The export is not stored on the server.
- **Old records:** documents without a `masterSubjectId` are handled by the subject scope rules (`features/master-subject`); the code read did not show a migration.
- **Word saved from the reader:** the word goes to the word list (see [my-words](../../language/my-words/README.md)); it is not part of Margin's own data.

## Links to other apps' data

- Writes to the word list (`features/linguistic/words`, shown as **My Words**) through **Save this word**.
- Reads the current master subject and the language-pair profile for word saving.

## Open questions

- The limit in `READER_MAX_MB` is read from the environment. Its value is not recorded here.
- The text cache's exact fields were not read in full.

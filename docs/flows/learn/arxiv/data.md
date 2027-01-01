# arXiv Papers: data

## Records the app reads or writes

- **Paper chat (one per user and paper)**
  - Storage: a JSON file under the app data folder: `DATA_DIR/arxiv-chat/<owner-hash>/<paper-id>.json` (from `lib/chat-store.ts` and `features/learning/arxiv/types.ts`). The owner folder is a 24-character hash of the signed-in user's name.
  - Owner key: the signed-in user, set by the server from the session.
  - Write frequency: each question and answer (two messages), and each clear.
- **Reading list**
  - Storage: none of its own. Built each time from the paper chats of the current subject.
  - Owner key: same as the chats.
- **Search results and paper views**
  - Storage: none. They come from arXiv and the AI model on each request and are shown in the browser.
- **Form draft** (interest and order)
  - Storage: browser local storage, key `learning.arxiv.suggest.v1` (from `ArxivSuggestPage.tsx`, `STORAGE_KEY`).
  - Owner key: the browser.

## Fields of a paper (`PaperSchema`)

- **id**: text. arXiv id without version, for example `1706.03762` or `hep-th/9901001`.
- **title**: text.
- **authors**: list of names.
- **abstract**: text, the abstract as arXiv gives it.
- **published**: date text.
- **updated**: date text.
- **primary_category**: text, the main subject code.
- **categories**: list of subject codes.
- **abs_url**: link to the arXiv abstract page.
- **pdf_url**: link to the PDF.

## Fields of a suggested paper (`SuggestedPaperSchema`)

- All paper fields, plus **why_read**: text written by the model; empty when the AI step was unavailable.

## Fields of the suggestion form (`SuggestFormSchema`)

- **interest**: text. What the learner wants to read about. Required; 3 to 300 characters. Message: "Describe what you want to read about (at least 3 characters)".
- **sort**: `relevance` ("Most relevant") or `date` ("Newest first"). Default `relevance`.

## Fields of a paper view (`PaperViewSchema`)

- **paper**: a paper record.
- **summary**: text written by the model from the abstract only; empty when unavailable.
- **text_available**: true or false. Whether the full text can be read for chat.
- **note**: optional text.

## Fields of a saved chat (`PaperChatSchema`)

- **owner**: text. The signed-in user. Required.
- **masterSubjectId**: optional text. The subject the chat belongs to. Chats without one belong to the oldest subject.
- **paper_id**: text. Required.
- **paper_title**: text.
- **messages**: list of messages, kept to the last 200.
  - **role**: `user` or `assistant`.
  - **content**: text.
- **createdAt**: date text.
- **updatedAt**: date text.

## Fields of a reading item (`ReadingItem`)

- **paper_id**, **paper_title**, **questions** (number of user turns), **updatedAt**, **lastQuestion** (the latest question, cut at 120 characters with an ellipsis). The list holds at most 8 items.

## Example (made-up values, labelled Example)

```
{
  "owner": "(hashed user)",
  "masterSubjectId": "example-subject",
  "paper_id": "1706.03762",
  "paper_title": "Example paper title",
  "messages": [
    { "role": "user", "content": "What is the main idea?" },
    { "role": "assistant", "content": "Example answer." }
  ],
  "createdAt": "2027-01-01T09:00:00.000Z",
  "updatedAt": "2027-01-01T09:01:00.000Z"
}
```

## Lifecycle

- **Created:** on the first question for a paper.
- **Changed:** each question and answer adds two messages; the oldest messages are dropped beyond 200.
- **Deleted:** "Clear chat" deletes the chat file for that paper. The code has no bulk delete.
- **Exported:** not exported by this app.
- **Old records:** chats from before master subjects have no `masterSubjectId`; they belong to the oldest subject.

## Links to other apps' data

- Reads the current master subject (from the Learn layout). Reads no other app's records.

## Open questions

- The full list of stored fields was read to `updatedAt`; the sort order of the chat list was not read.

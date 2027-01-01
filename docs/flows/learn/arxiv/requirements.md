# arXiv Papers: requirements

Status key: Built, Partial, Not built, Unknown. Source paths are under `webui/src/`.

## Functional requirements

- **ARXIV-FR-01 (Built):** The learner can describe an interest of 3 to 300 characters and get suggested papers.
  - Acceptance: typing two characters and submitting shows "Describe what you want to read about (at least 3 characters)".
  - Source: `features/learning/arxiv/types.ts` (`SuggestFormSchema`), `actions/arxiv.ts`.
- **ARXIV-FR-02 (Built):** The learner can choose "Most relevant" or "Newest first" for the search.
  - Acceptance: choosing "Newest first" sends `date` to the search.
  - Source: `types.ts` (`SORT_OPTIONS`), `ArxivSuggestPage.tsx`.
- **ARXIV-FR-03 (Built):** Suggested papers carry a reason to read, written by the model, when the AI step works.
  - Acceptance: with the model working, each card shows "Why read it (AI, from the abstract)"; with it unavailable, the papers are still listed.
  - Source: `lib/rank.ts`, `types.ts` (`SuggestedPaperSchema.why_read`).
- **ARXIV-FR-04 (Built):** A pasted arXiv id or link opens its paper.
  - Acceptance: pasting `1706.03762` and opening it goes to `/learn/arxiv/paper/1706.03762`; pasting text with no id shows "Paste an arXiv id (like 1706.03762) or an arxiv.org link."
  - Source: `ArxivSuggestPage.tsx`, `lib/arxiv-id.ts`.
- **ARXIV-FR-05 (Built):** Old-style ids that contain a slash open correctly.
  - Acceptance: `/learn/arxiv/paper/hep-th/9901001` loads the paper.
  - Source: `app/(authenticated)/learn/arxiv/paper/[...id]/page.tsx`.
- **ARXIV-FR-06 (Built):** The paper page shows the abstract and a reader, and links to arXiv and the PDF.
  - Acceptance: the page shows "Abstract", "Read", "Open on arXiv", and "Open PDF".
  - Source: `components/pages/ArxivPaperPage.tsx`.
- **ARXIV-FR-07 (Built):** Questions are answered from the paper's full text, with one saved chat per user and paper.
  - Acceptance: a question adds two messages to the saved chat; reloading the page shows them.
  - Source: `lib/paper-chat.ts`, `lib/chat-store.ts`, `components/chat/PaperChatPanel.tsx`.
- **ARXIV-FR-08 (Built):** Starter questions and a clear-chat action exist; clear needs a second tap.
  - Acceptance: the first tap on "Clear chat" shows "Tap again to clear this chat".
  - Source: `PaperChatPanel.tsx`.
- **ARXIV-FR-09 (Built):** "Continue reading" lists up to 8 papers with questions, in the current subject.
  - Acceptance: a paper with one question appears with its count and last question.
  - Source: `lib/reading-list.ts`, `components/ReadingList.tsx`.
- **ARXIV-FR-10 (Built):** When the full text is unavailable, chat is turned off with a note, and the PDF can still be read.
  - Acceptance: the note "Chat is not available for this paper…" appears.
  - Source: `components/pages/ArxivPaperPage.tsx`.

## Non-functional requirements

- **ARXIV-NFR-01 (Built):** The user must be signed in for every action.
  - Acceptance: each server action calls the identity check before it reads data.
  - Source: `actions/arxiv.ts`, `app/(authenticated)/learn/layout.tsx`.
- **ARXIV-NFR-02 (Built):** Limits on size: HTML up to 5,000,000 bytes, text up to 400,000 characters, chat context up to 60,000 characters, 200 messages kept per chat.
  - Acceptance: constants in `lib/arxiv-client.ts`, `lib/paper-chat.ts`, `lib/chat-store.ts`.
- **ARXIV-NFR-03 (Unknown):** Retention of chat files and of arXiv and model data.
  - Acceptance: a written retention rule exists. Not found in the code read.
- **ARXIV-NFR-04 (Unknown):** Phone layout and keyboard use in a real browser.
  - Acceptance: a manual test. Not run.

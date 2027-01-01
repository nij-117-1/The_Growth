# arXiv Papers: flow

## Page order

1. The learner opens `/learn/arxiv`. The empty state shows "No papers yet", or the last results and the "Continue reading" list appear.
2. The learner types an interest (3 to 300 characters) and picks an order, then taps **Suggest papers**.
   - Branch: the learner pastes an arXiv id or link in "Already have a paper?" and opens it directly.
   - Branch: no papers are found. The note explains, and the search is retried with the query as sent.
3. The learner opens a suggestion. The browser goes to `/learn/arxiv/paper/<id>`.
4. The paper page loads the paper. The learner reads the abstract and the reader, or switches to **Chat**.
   - Branch: the full text cannot be read. The chat shows its note, and the PDF can still be read.
   - Branch: the paper id is unknown. "No paper with that id" is shown, with a back link.
5. The learner asks a question, or taps a starter question. The answer appears in the chat.
6. The learner may clear the chat, or return to the suggestions.

## Page: arXiv Papers suggestions (`/learn/arxiv`)

### Identity

- Route: `/learn/arxiv`
- Source: `webui/src/app/(authenticated)/learn/arxiv/page.tsx` (server component) renders `features/learning/arxiv/components/pages/ArxivSuggestPage.tsx` (client).

### Purpose

Turn one interest into a short list of papers, and open one to read it and ask about it.

### Layout regions

1. Page title and description.
2. Form column: "Already have a paper?" box, the interest field with examples, the order choice, the submit row.
3. Results column: suggestion cards, or the empty state.
4. "Continue reading" list (when there are chats).

### On-screen text

- Title: "arXiv Papers"
- Description: "Go from a topic to the research papers worth your time, then read one and ask it questions."
- Busy box: "Searching arXiv… this can take a moment."
- "Already have a paper?" box: placeholder "arXiv link or id"; error "Paste an arXiv id (like 1706.03762) or an arxiv.org link."
- Interest field: label "Interest", hint "A few specific words work best", placeholder "e.g. Retrieval-augmented generation"
- Example chips group: "Example interests"; chips "Retrieval-augmented generation", "Protein structure prediction", "Quantum error correction", "Diffusion models"
- Order group label: "Order". Choices: "Most relevant" (hint "Best match for your interest"), "Newest first" (hint "Recently submitted papers").
- Submit: "Suggest papers". Pending: "Searching arXiv…"
- Form note: "Sends your interest to arXiv search. The titles and abstracts it returns are then sent to the AI model for your account to rank. Nothing else is sent."
- Empty state: title "No papers yet"; text begins "Type an interest on the left, for example “Diffusion models”, then choose Suggest papers."
- "Continue reading" card: title "Continue reading"; button "Continue".

### States

- **Empty:** "No papers yet" with the example text.
- **Loading:** the busy box "Searching arXiv… this can take a moment." The form stays visible.
- **Error:** the server's message; the interest is kept.
- **Success:** suggestion cards, each with a link to the paper page.

### Actions

- **Suggest papers:** runs the search and ranking. Undo: none; run again.
- **Example chip:** fills the interest. Does not search.
- **Open the pasted id:** goes to the paper page. Does not search.
- **Continue:** opens the paper page for that reading item.
- **Open the pasted id:** see above.

## Page: arXiv paper (`/learn/arxiv/paper/[...id]`)

### Identity

- Route: `/learn/arxiv/paper/[...id]`
- Source: `webui/src/app/(authenticated)/learn/arxiv/paper/[...id]/page.tsx` (server component) renders `features/learning/arxiv/components/pages/ArxivPaperPage.tsx` (client).

### Purpose

Read one paper's abstract and text, and ask questions about it.

### Layout regions

1. Back link "All suggestions", the paper title, and the hint line.
2. Paper facts: authors, "Open on arXiv", "Open PDF".
3. Tab switch (labelled "Show paper or chat"): "Paper" and "Chat".
4. Paper view: the "Abstract" section and the "Read" section.
5. Chat view: the "Ask about this paper" heading, the starter questions, the chat history, and the question box.

### On-screen text

- Hint under the title: "Read the paper, then ask questions about it. Chat answers come from its full text."
- Back link: "All suggestions"
- Authors fallback: "Authors not listed"
- Links: "Open on arXiv", "Open PDF"
- Tab switch label: "Show paper or chat". Options: "Paper", "Chat".
- Sections: "Abstract"; "Read" with the note "If the PDF does not appear here, use "Open PDF" above."
- Chat heading: "Ask about this paper"
- Chat not available: "Chat is not available for this paper, because its full text could not be read from arXiv's HTML version. You can still read the PDF."
- Loading: "Loading the paper from arXiv…"
- Error: "The paper could not be loaded. Check your connection and try again." Button "Try again" (or "Trying again…" while it runs).
- Not found: title "No paper with that id"; button "Back to suggestions".
- Chat panel (`PaperChatPanel.tsx`): group label "Starter questions"; starter questions "Explain the main idea in simple words", "What problem does it solve, and why does it matter?", "What are the limitations?", "What should I know before reading it?"; label "Your question"; placeholder "e.g. What dataset did they train on, and how was it split?"; send button "Ask" (pending "Working…"); clear button "Clear chat" (confirm "Tap again to clear this chat"); roles "You" and "Assistant"; busy "Working on it. This can take a moment."; errors "The question could not be sent. Your text is kept, so you can try again." and "The chat could not be cleared."
- Data note: "AI answers from this paper's text. Your question, parts of the paper and recent chat go to the AI model for your account. Check important claims in the paper."

### States

- **Empty chat:** the starter questions and an empty history.
- **Loading:** "Loading the paper from arXiv…" or "Working on it. This can take a moment."
- **Error:** the message above; typed text is kept.
- **Success:** the answer is added to the chat; the chat is saved.

### Actions

- **Open on arXiv:** links to the arXiv abstract page. **Open PDF:** opens the PDF in a new tab (`target="_blank"`).
- **Starter question:** sends that question.
- **Ask:** sends the typed question. Ctrl+Enter or Cmd+Enter also sends from the question box; plain Enter does not.
- **Clear chat:** first tap shows "Tap again to clear this chat"; second tap clears this paper's chat only.

### Data on this page

See [data.md](data.md).

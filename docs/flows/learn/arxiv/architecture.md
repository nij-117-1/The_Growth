# arXiv Papers: architecture

## The parts

- **Suggest route page** (`webui/src/app/(authenticated)/learn/arxiv/page.tsx`, server component): sets the title and renders the suggestions page.
- **Paper route page** (`webui/src/app/(authenticated)/learn/arxiv/paper/[...id]/page.tsx`, server component): joins the id segments back into one paper reference (decoding each part) and renders the paper page.
- **Suggestions page** (`features/learning/arxiv/components/pages/ArxivSuggestPage.tsx`, client): the interest form, the example interests, the order choice, the results, and "Continue reading".
- **Paper page** (`features/learning/arxiv/components/pages/ArxivPaperPage.tsx`, client): loads the paper, shows the abstract and reader, and hosts the chat panel.
- **Chat panel** (`features/learning/arxiv/components/chat/PaperChatPanel.tsx`, client): starter questions, the question box, the answers, and "Clear chat".
- **Result and list parts** (`components/results/ArxivSuggestResult.tsx`, `components/ReadingList.tsx`): one suggested paper card, and the "Continue reading" list.
- **Server actions** (`features/learning/arxiv/actions/arxiv.ts`): `suggestPapersAction`, `listReadingAction`, `getPaperAction`, `askPaperAction`, `clearPaperChatAction`. Each returns `{ ok, data }` or `{ ok: false, error }`.
- **arXiv client** (`lib/arxiv-client.ts`): calls arXiv's search API and HTML pages; limits the HTML size and the text length.
- **Atom parser** (`lib/atom.ts`): reads arXiv's Atom feed. **Id parser** (`lib/arxiv-id.ts`): reads bare ids and arxiv.org links.
- **Ranking** (`lib/rank.ts`): asks the AI model to pick and explain papers from the candidates.
- **Section and text tools** (`lib/sections.ts`, `lib/html-text.ts`): split the paper into sections and turn its HTML into plain text.
- **Paper chat** (`lib/paper-chat.ts`, `answerFromPaper`): builds the answer prompt from the paper text, within a budget of 60,000 characters.
- **Chat store** (`lib/chat-store.ts`): reads and writes one chat file per user and paper, keeps the last 200 messages.
- **Reading list** (`lib/reading-list.ts`): builds the "Continue reading" items (up to 8), from chats in the current subject.

## Server and browser split

- The search of arXiv, the reading of the paper text, the AI ranking, and the answer all run on the server.
- The browser shows the forms and the results, and sends only the interest, the order, the paper reference, and the question.
- Why it matters: the AI key stays on the server, and the chat file is written only by the server, for the signed-in user.

## Request path

```
Suggest form (browser)
  → suggestPapersAction (server action)
    → validateIdentity
    → searchPapers (arXiv search API, up to 10 candidates)
    → if none: retry with the query as sent
    → ranking step in lib/rank.ts (signed-in user's AI model, light tier)
    → return { interest, query_used, papers, generated_at, note }

Paper page (browser)
  → getPaperAction (server action) → arXiv paper record + full text (HTML version) + summary
  → askPaperAction (server action) → answerFromPaper (AI model, full text within budget) → appendTurn (chat file)
```

## Connections to other apps

- The chat is scoped to the current master subject (the subject chosen on the Learn page). Chats from another subject are not shown.
- The reading list is built from the same chat files; it does not read other apps.

## AI and external calls

- **arXiv search and paper pages (external, no AI):** sent: the interest text as a search query; for a paper, the arXiv id. Returned: titles, authors, abstracts, dates, categories, and links; for the full text, the HTML version of the paper. Failure: the page shows "The paper could not be loaded. Check your connection and try again." and a "Try again" button; the chat note says the full text could not be read.
- **AI ranking (signed-in user's model):** sent: the interest and the titles and abstracts of the candidates. Returned: a reason for each paper ("Why read it (AI, from the abstract)"). The person sees the note "Sends your interest to arXiv search. The titles and abstracts it returns are then sent to the AI model for your account to rank. Nothing else is sent." Failure: the papers are shown without reasons.
- **AI chat (signed-in user's model):** sent: the question, parts of the paper text, and recent chat turns. Returned: an answer. The person sees "AI answers from this paper's text. Your question, parts of the paper and recent chat go to the AI model for your account. Check important claims in the paper." On failure the typed text is kept and the message is "The question could not be sent. Your text is kept, so you can try again."
- **eu-compliance-review applies:** the chat stores the person's questions and the answers in a file under the app data folder, and sends the question and paper text to the AI model.
- Environment: no environment variable is read by the arXiv client; the data folder comes from `DATA_DIR`.

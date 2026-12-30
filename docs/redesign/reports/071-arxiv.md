# 071 arXiv: /learn/arxiv and /learn/arxiv/paper/[...id]

Goal: find research papers on a topic, pick one worth reading, read it, and ask it questions. Someone who comes back should pick up where they left off.

## What was wrong
- Nothing showed a person's progress. A paper with saved questions was only reachable by remembering its id or searching again.
- The empty results state was a plain card with a sentence of instructions.
- The paper page showed "Loading the paper…" as plain text. Its load error and "chat not ready" error were hand-built blocks, not the shared ones.
- The desktop paper page is fine in layout: paper and PDF on the left, chat on the right. The phone Paper and Chat switch works.

## What changed
- "Continue reading" list: papers the user has asked about, newest first, with question count, date and the last question (cut to 120 characters). Each row has a Continue link. Up to 8 papers. Scoped to the active master subject, as chats already are.
  - Phones: shown on the search page above "Already have a paper?".
  - Desktop: shown beside the empty results when there is no result; after a search it moves to the left column.
- Empty results state now uses the shared `EmptyState`, with the example topic and what each result contains.
- Paper page: loading uses `LoadingState`; load errors use `ErrorState` with Try again; "chat not ready" uses `ErrorState` and says the PDF still works; a missing paper uses `EmptyState` with an id example.
- Added `listChats` to the chat store and `listReadingAction` to the Server Action file. Existing actions and saved chat files are unchanged.
- Both main components carry the "Adopted design" comment.
- Unchanged: search, sort order, examples, "Already have a paper?", the AI disclosure, chat, clear chat, export, the PDF reader, and the phone switch.

## Verified
- `reading-list.test.ts` (new, node:test): 6 of 6 pass. Covers scope (untagged chats, tagged chats, no subject), ordering, dropping chats with no questions, the 120-character cut and the cap of 8.
- `tsc --noEmit`: no errors in the arXiv folders.
- Playwright, existing specs `learn-arxiv.spec.ts` and `learn-arxiv-paper-id.spec.ts` on 8120: 11 of 11 pass with no spec change.
- Screenshots (QA account qa071 with two fake saved chats): suggest page at 1366 and 390 in light; 390 in dark; paper page at 390 (paper and chat view); not-found state at 1366. No sideways scrolling and no console errors.

## Not verified
- The paper page in dark mode after this change, and the desktop error states (only the not-found state was seen on screen).
- Filled search results and AI ranking (no model in QA).
- The PDF did not render in QA (the frame was blank), so it is unchecked here.
- Keyboard walk-through and screen reader.
- The "Continue reading" list has no Playwright test yet; it needs saved chats in the e2e account.

## Shared requests
None.

## Open decision for the owner
- The Continue reading list depends on saved chats. A person who has only read a paper, without asking a question, does not appear. Should opening a paper also save it to the list?
- The phone reader shows no PDF (only "Open PDF"). This was kept because the in-app PDF frame is desktop only; a phone reader would be a larger change.

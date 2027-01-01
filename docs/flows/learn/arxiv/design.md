# arXiv Papers: design

## Layout

### Desktop and phone

- The column arrangement was not verified from the source. The pages use the shared Learn shell. Check at 1366 by 768 and at phone width before relying on it (see Open questions in [README.md](README.md)).
- Shared Learn rule: buttons and inputs are at least 44 pixels tall on tablets and landscape phones, and field text is 16 pixels so iOS does not zoom (`webui/src/app/(authenticated)/learn/layout.tsx`).
- The paper page has a two-option tab switch labelled "Show paper or chat" (Paper, Chat).

## Patterns

- **Form card:** the interest field with example chips, the Order choice, and the submit row.
- **Suggestion card:** the title, authors (or "Authors not listed"), the date (or "Date unknown"), and a "Why read it (AI, from the abstract)" line, with a link to the paper.
- **Reading list card:** the "Continue reading" list, with a "Continue" button for each item.
- **Tab switch:** Paper and Chat.
- **Chat messages:** a label "You" or "Assistant" above each message.
- **Empty state:** icon, title "No papers yet", and an example.
- **Two-tap confirm:** for Clear chat.

## Colour roles

- **Primary action:** Suggest papers, Ask.
- **Error:** the error message for a failed load or send.
- **Muted text:** hints, the note under the form, and the authors and date fallbacks.

## Interaction rules

- Nothing is searched on typing; a search starts on Suggest papers.
- Starter questions send at once.
- Clear chat needs a second tap.
- In the chat box, Ctrl+Enter or Cmd+Enter sends; plain Enter does not.
- Error messages keep the typed text.

## Exceptions to the project UI rules (webui/AGENTS.md)

- **"Continue reading" list above the search.** The source comment at the top of `ArxivSuggestPage.tsx` says the page is an "Adopted design (design-lab, 2026-12-30)". The reason given: returning to a paper is one tap.
- **Empty results use real examples.** The same comment says the empty results state "uses EmptyState with real examples instead of a plain card". The reason is the same design decision.
- **Starter questions send at once.** AGENTS.md asks for one primary action per view. The starter questions are shortcuts; the code gives no reason, so this is an exception with no stated reason.

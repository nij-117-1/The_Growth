# Trends & Latest News: requirements

Status key: Built, Partial, Not built, Unknown. Source paths are under `webui/src/`.

## Functional requirements

- **TRENDS-FR-01 (Built):** The learner can search news on a topic of 2 to 200 characters.
  - Acceptance: typing one character and submitting shows "Enter a topic (at least 2 characters)".
  - Source: `features/learning/trends/types.ts` (`TrendsFormSchema`).
- **TRENDS-FR-02 (Built):** The learner can pick one of four time windows: "Past day", "Past week", "Past month", "Past year".
  - Acceptance: selecting "Past month" sends `m` with the search.
  - Source: `features/learning/trends/types.ts` (`TIME_WINDOWS`), `components/pages/TrendsPage.tsx`.
- **TRENDS-FR-03 (Built):** With "Latest news only" on, the query adds "latest news" and the stories are sorted newest first.
  - Acceptance: with the checkbox on, the note reads "… with “latest news” added"; the stories appear newest first.
  - Source: `features/learning/trends/lib/query.ts`, `actions.ts`, `lib/parse-news.ts`.
- **TRENDS-FR-04 (Built):** Each result has an AI summary and a "Why it matters" line for each story the model picked.
  - Acceptance: with the model working, the result shows "Summary" and "Latest stories".
  - Source: `features/learning/trends/lib/summarise.ts`, `components/results/TrendsResult.tsx`.
- **TRENDS-FR-05 (Built):** If the AI summary fails, the headlines are shown with a note that says so.
  - Acceptance: with the model unavailable, the note starts "The AI summary could not be made, so the headlines are shown without one."
  - Source: `features/learning/trends/actions.ts`.
- **TRENDS-FR-06 (Built):** If no stories are found, a note explains it and a wider-window button appears.
  - Acceptance: a query with no hits shows "No news found for …" and "Search the …" (or "Too few stories? Search the …" when fewer than 3 stories).
  - Source: `actions.ts`, `TrendsResult.tsx` (`THIN_RESULT` is 3).
- **TRENDS-FR-07 (Built):** Recent topics are offered as chips; when there is no history, four examples are offered.
  - Acceptance: with no history, the chip label reads "Try a topic" and the examples are "Artificial intelligence", "Renewable energy", "Cybersecurity", "Electric vehicles".
  - Source: `components/pages/TrendsPage.tsx`, `lib/recent-topics.ts`.
- **TRENDS-FR-08 (Built):** The draft and the last searches are kept in the browser, and can be cleared.
  - Acceptance: a search survives a page reload; "Clear history" asks for a second tap before clearing.
  - Source: `components/pages/TrendsPage.tsx`, shared explainer components.
- **TRENDS-FR-09 (Built):** Story links open in a new tab.
  - Acceptance: each story link has `target="_blank"` and `rel="noopener noreferrer"`.
  - Source: `components/results/TrendsResult.tsx`.

## Non-functional requirements

- **TRENDS-NFR-01 (Built):** The search and the AI call run on the server; the browser does not call them.
  - Acceptance: the network calls from the browser go to the action, not to the search server.
  - Source: `features/learning/trends/actions.ts`.
- **TRENDS-NFR-02 (Built):** The user must be signed in.
  - Acceptance: the action calls `validateIdentity` before searching.
  - Source: `actions.ts`, `app/(authenticated)/learn/layout.tsx`.
- **TRENDS-NFR-03 (Unknown):** Retention of the browser history and the search server logs.
  - Acceptance: a written retention rule exists for both. Not found in the code read.
  - Source: none.
- **TRENDS-NFR-04 (Unknown):** Phone and keyboard behaviour in a real browser.
  - Acceptance: a manual test at phone width and keyboard-only use. Not run.
  - Source: `components/pages/TrendsPage.tsx` (classes only).

# 80/20 Topics: requirements

Status key: Built, Partial, Not built, Unknown. Source paths are under `webui/src/`.

## Functional requirements

- **PARETO-FR-01 (Built):** The learner can make a topic list from a field, a level, and a goal.
  - Acceptance: "Generate topics" saves a list and opens its detail.
  - Source: `features/learning/pareto-topics/actions.ts` (`createParetoListAction`), `components/ParetoNewView.tsx`.
- **PARETO-FR-02 (Built):** The field can be filled from a hand-off link, and from the worked examples.
  - Acceptance: `/learn/pareto-topics/new?field=X` fills the field; "Try an example" fills the field and goal.
  - Source: `app/(authenticated)/learn/pareto-topics/new/page.tsx`, `options.ts` (`PARETO_EXAMPLES`).
- **PARETO-FR-03 (Built):** The learner can tick the topics they will learn, and the page shows the share of work they cover.
  - Acceptance: a tick saves at once; the coverage is the total of the ticked shares, capped at 100.
  - Source: `actions.ts` (`toggleParetoTopicAction`), `lib/coverage.ts`, `components/CoverageBar.tsx`.
- **PARETO-FR-04 (Built):** A failed tick is undone and the message says so.
  - Acceptance: with the save failing, the tick returns and "Could not save that tick. It has been undone." is shown.
  - Source: `components/ParetoListDetail.tsx`.
- **PARETO-FR-05 (Built):** "Find more topics" adds topics using the same form; kept topics stay.
  - Acceptance: after Find more, the kept topics are still ticked; "No new topics this time…" appears when nothing new comes back.
  - Source: `actions.ts` (`findMoreParetoTopicsAction`).
- **PARETO-FR-06 (Built):** Changing the details asks for confirmation before new topics are generated.
  - Acceptance: "Find new topics with these details?" must be confirmed.
  - Source: `components/ParetoEditForm.tsx`.
- **PARETO-FR-07 (Built):** The kept topics can be copied or downloaded as Markdown, in the browser.
  - Acceptance: "Copy as Markdown" shows "Kept topics copied as Markdown."; a copy failure offers Download.
  - Source: `components/KeptExport.tsx`, `lib/export.ts`.
- **PARETO-FR-08 (Built):** A list can be deleted after a confirm.
  - Acceptance: "Delete this topic list?" must be confirmed; success shows "Topic list deleted."
  - Source: `components/ParetoListDetail.tsx`, `actions.ts` (`deleteParetoListAction`).
- **PARETO-FR-09 (Built):** A missing list shows "List not found".
  - Acceptance: an unknown id shows the "List not found" page with "All topic lists".
  - Source: `app/(authenticated)/learn/pareto-topics/[id]/page.tsx`.
- **PARETO-FR-10 (Built):** The model's reply is checked before it is saved.
  - Acceptance: an empty or unusable reply shows "No topics returned" and nothing is saved.
  - Source: `lib/validate.ts`, `lib/normalise.ts`, `actions.ts`.

## Non-functional requirements

- **PARETO-NFR-01 (Built):** The user must be signed in; lists are stored per user.
  - Acceptance: every action reads the signed-in identity on the server.
  - Source: `actions.ts`, `lib/store.ts`.
- **PARETO-NFR-02 (Built):** The AI output is labelled as AI-generated and says to check it before keeping.
  - Acceptance: the label "AI-generated · check before you keep" is on the detail page.
  - Source: `components/ParetoListDetail.tsx`.
- **PARETO-NFR-03 (Unknown):** Retention of the lists and the AI replies.
  - Acceptance: a written retention rule exists. Not found in the code read.
- **PARETO-NFR-04 (Unknown):** Phone layout and keyboard use in a real browser.
  - Acceptance: a manual test. Not run.

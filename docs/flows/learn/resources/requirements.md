# Resources: requirements

Status meanings: Built (the code does it and the read confirmed it), Partial (part of it is in the code), Not built (asked for but absent), Unknown (could not be confirmed by reading).

## Functional requirements

- RESOURCES-FR-01: The person can ask for resources from a background subject and a target topic. Status: Built. Acceptance: "Suggest Resources" or "Search & Suggest" with both fields shows a list. Empty fields show "Background subject is required" or "Target topic is required". Source: `components/pages/ResourceSuggestorPage.tsx`, `types/index.ts` (`ResourceSuggestorFormSchema`), `actions/suggest.ts`.
- RESOURCES-FR-02: The person can choose a search mode with two tabs, "Web search" and "AI only". Status: Built. Acceptance: the selected tab changes the button text and the mode note. Source: `types/index.ts` (`SEARCH_MODES`), `ResourceSuggestorPage.tsx`.
- RESOURCES-FR-03: Web search lists only links that were found in search results. Status: Built. Acceptance: a link not in the search results is dropped; a kept link is shown "From web search". Source: `lib/web-generate.ts` (step 3 and the comment), `lib/sources.ts` (`keepListedResources`, `stripUnlistedLinks`).
- RESOURCES-FR-04: AI only mode answers from the model alone, and its links are not checked. Status: Built. Acceptance: the result shows "Unchecked link" on its links. Source: `lib/generate.ts`, `ResourceSuggestorResult.tsx`.
- RESOURCES-FR-05: A web run with no usable results falls back to AI only, and the person is told. Status: Built. Acceptance: "Web search returned no usable results, so these are AI suggestions. They were not checked against the web." shows. Source: `lib/web-generate.ts` (`FALLBACK_NOTE`, `MIN_RESOURCES`).
- RESOURCES-FR-06: The person can choose a preferred format. Status: Built. Acceptance: the six format choices are listed and "Any format (mix)" is the default. Source: `lib/options.ts`.
- RESOURCES-FR-07: The person can add preferences of up to 1000 characters. Status: Built. Acceptance: the field has the placeholder text and the limit. Source: `ResourceSuggestorFormSchema`.
- RESOURCES-FR-08: Each resource shows why it is recommended, what to know first, how to get it and its estimated time. Status: Built. Acceptance: the card shows "Why this one", "Before you start" and "How to get it". Source: `ResourceSuggestorResult.tsx`, `ResourceItemSchema`.
- RESOURCES-FR-09: The person sees the learning path summary and next steps. Status: Built. Acceptance: "Learning Path Summary" and "Next Steps" headings appear. Source: `ResourceSuggestorResult.tsx`.
- RESOURCES-FR-10: The person can refine the list with one more constraint: "More videos", "More free" or "Shorter path". Status: Built. Acceptance: each refine runs once more with the extra constraint and adds a history entry. Source: `lib/refinements.ts`, `ResourceSuggestorPage.tsx`.
- RESOURCES-FR-11: The person can save and mark a resource done. Status: Built. Acceptance: "Save" becomes "Saved" and "Mark done" becomes "Done"; the history entry keeps the state. Source: `ResourceSuggestorResult.tsx` (`onProgress`), `ResourceSuggestorPage.tsx` (`updateProgress`), `hooks/useSuggestHistory.ts` (`updateResult`).
- RESOURCES-FR-12: The last 10 runs are kept in the browser and can be reopened. Status: Built. Acceptance: opening an entry fills the form and shows its result without a new run. Source: `hooks/useSuggestHistory.ts` (`HISTORY_LIMIT`), `SuggestHistoryPanel.tsx`.
- RESOURCES-FR-13: Example fills change the fields only. Status: Built. Acceptance: the note "Fills the fields. Nothing is sent until you press the button." is shown, and no run starts. Source: `components/starters/ExampleStarters.tsx`, `lib/starters.ts`.
- RESOURCES-FR-14: A failed run keeps the person's inputs. Status: Built. Acceptance: the note "Failed runs keep your inputs." is shown under the button, and the form keeps its values. Source: `ResourceSuggestorPage.tsx`, `actions/suggest.ts`.
- RESOURCES-FR-15: Links open in a new tab. Status: Built. Acceptance: the link text "(opens in a new tab)" is shown. Source: `ResourceSuggestorResult.tsx`.

## Non-functional requirements

- RESOURCES-NF-01 (security): the suggest action checks identity on the server before any model or search call. Status: Built. Acceptance: a call without identity is refused. Source: `actions/suggest.ts` (`validateIdentity`).
- RESOURCES-NF-02 (privacy): the page says what is sent to the model in each mode. Status: Built. Acceptance: the AI-only note reads "Sends your background, target topic, format and preferences to the AI model for your account. Nothing is searched." Source: `ResourceSuggestorPage.tsx`.
- RESOURCES-NF-03 (privacy, web search): the search step sends only the queries, and the queries are built from the topic only. Status: Partial. Acceptance: no background or preference text appears in a search query. Source: `lib/web-generate.ts` (header comment: "topic only, no personal details"). The prompt text was not read in full, and the page's web note says "built from your topic and level". See RESOURCES-Q-01.
- RESOURCES-NF-04 (storage): nothing from a run is stored on the server; history is kept in the browser only, for the last 10 runs. Status: Built. Acceptance: no server record is created by a run. Source: `hooks/useSuggestHistory.ts`, `actions/suggest.ts`.
- RESOURCES-NF-05 (limits): the search is bounded to 12 candidates and a 25-second budget. Status: Built. Acceptance: a run with a slow search stops at the budget. Source: `lib/web-context.ts` (`MAX_CANDIDATES`, `SEARCH_BUDGET_MS`). Not load-tested.
- RESOURCES-NF-06 (errors): failures return `{ ok: false, error }` with a readable message. Status: Built. Acceptance: "No suggestions could be made. Please try again." appears on an unknown failure. Source: `actions/suggest.ts`.
- RESOURCES-NF-07 (AI transparency): results say whether they came from search, and AI-only results are labelled. Status: Built. Acceptance: "From web search" and "Unchecked link" badges, and the fallback note. Source: `ResourceSuggestorResult.tsx`, `lib/web-generate.ts`.
- RESOURCES-NF-08 (accessibility): the mode choices have a pressed state; the refine controls are a labelled group. Status: Built. Acceptance: the screen reader reads "Refine this list" for the group. Source: `ResourceSuggestorPage.tsx`, `ResourceSuggestorResult.tsx`. Not run with a screen reader.

## Open questions

- RESOURCES-Q-01: The web mode note says the search sends "searches built from your topic and level". The code comment says the queries are "topic only, no personal details". Which is the rule? The note and the prompt should agree. Confirm what the level field adds to the search queries.
- RESOURCES-Q-02: The search service's settings and its failure messages were not read here.
- RESOURCES-Q-03: The history panel's heading and clear-control text were not read in full.

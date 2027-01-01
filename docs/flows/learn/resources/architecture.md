# Resources: architecture

## The parts

Page (`webui/src/app/(authenticated)/learn/resource-suggestor/page.tsx`): a server component. It sets the page title and metadata and renders `ResourceSuggestorPage`.

Page component (`webui/src/features/learning/resource-suggestor/components/pages/ResourceSuggestorPage.tsx`): a client component. It holds the form (with validation), the search mode tabs, the run state, the history, and the refine controls. Its main calls are `resourceSuggestAction` for each run and `useSuggestHistory()` for the history.

Result (`components/results/ResourceSuggestorResult.tsx`): the list of resource cards, each with "Save" / "Saved" and "Mark done" / "Done" controls, the path summary ("Learning Path Summary"), the next steps ("Next Steps"), the "Before you start" and "How to get it" details, and "Refine this list". A resource can show "From web search" when it came from a search result, and "Unchecked link" when it did not.

History (`components/history/SuggestHistoryPanel.tsx`, `hooks/useSuggestHistory.ts`): the last 10 runs, in the browser's local storage under the key `learning.resource-suggestor.history.v1`. Each entry keeps the form and the result. A bad entry is dropped on read, so one bad entry does not hide the rest.

Starters (`components/starters/ExampleStarters.tsx`, `lib/starters.ts`): example fills. They change the fields only; nothing is sent until the person presses the button.

Server action (`webui/src/features/learning/resource-suggestor/actions/suggest.ts`, `"use server"`): `resourceSuggestAction(input)` checks identity (`validateIdentity()`), builds the request from the form, and calls one of two generators:

- `generateResourceSuggestions(payload)` for AI only (`lib/generate.ts`).
- `generateWebResourceSuggestions(payload)` for web search (`lib/web-generate.ts`).

The action returns `{ ok: true, data }` or `{ ok: false, error }`. Its fallback error is "No suggestions could be made. Please try again."

Libraries (`webui/src/features/learning/resource-suggestor/lib/`):

- `generate.ts`: the AI-only call (one call, with the advisor instructions; default tier).
- `web-generate.ts`: the web mode in three steps (see Request paths). It is server-only.
- `web-context.ts`: runs the search queries against a shared search service. It keeps the titles, links and snippets only. No page is fetched. Up to 12 candidates are kept, 10 hits per query, and a 25-second budget for all searches.
- `sources.ts`: URL checks and cleanup: normalise a link, remove duplicates, keep only links that were listed, and strip unlisted links from text.
- `refinements.ts`: the three refine choices and their constraint texts.
- `options.ts`: the format choices ("Any format (mix)", "Video tutorials", "Books", "Online courses", "Hands-on projects", "Articles & docs").
- `starters.ts`: the example fills.
- Tests: `refinements.test.ts`, `sources.test.ts`, `starters.test.ts`, `strip-links.test.ts`, and `types/schemas.test.ts`.

Types (`types/index.ts`): the form schema (`ResourceSuggestorFormSchema`), the search modes (`SEARCH_MODES`: `web` and `llm`), the resource item, the search source, the response, and the refine ids.

## Limits

- Background subject: 1 to 500 characters ("Background subject is required" when empty).
- Target topic: 1 to 500 characters ("Target topic is required" when empty).
- Preferred format: up to 100 characters (default "any").
- Additional preferences: up to 1000 characters.
- Web candidates: up to 12 links per run; up to 10 hits per query; the search stops after a 25-second budget.
- Web plan: 3 to 5 search queries. The web list needs at least 3 resources (`MIN_RESOURCES`), or the run falls back.
- History: the last 10 runs.

## Request paths

AI only:

```
Browser: "Suggest Resources" → resourceSuggestAction({ ...form, search_mode: "llm" })
Server:  validateIdentity → build the request (format and preferences, and the refine constraint if any)
         → generateResourceSuggestions (one model call, default tier)
         → validate the response → return
Browser: shows the list; adds the run to History
```

Web search:

```
Browser: "Search & Suggest" → resourceSuggestAction({ ...form, search_mode: "web" })
Server:  validateIdentity → build the request
         → step 1: the model plans 3 to 5 search queries from the topic only (light tier)
         → step 2: the queries run on the search service; candidates are kept (up to 12)
         → step 3: the model picks resources from the candidate list only (light tier)
         → every kept link must be in the candidate list; others are dropped
         → if fewer than 3 usable resources remain, the run falls back to AI only and adds the note
Browser: shows the list; a resource is "From web search" when its link matched a result
```

Refine: the same request with one extra line of constraint from `refinements.ts`. Each refine is one more run.

## AI and external calls

What runs on the server:

- AI only: one model call for the list (default tier). It receives the background, the target, the format, the preferences and any refine constraint.
- Web search, step 1: one light-tier call that writes 3 to 5 queries from the topic only. The code comment says the queries contain "topic only, no personal details".
- Web search, step 2: search queries are sent to a shared search service (SearXNG, configured for the app). Only the query text leaves the app at this step.
- Web search, step 3: one light-tier call that receives the candidate list (titles, links, snippets) and the person's background, target and preferences, and picks resources.

What user data goes to the model: the background, the target, the format, the preferences and any refine constraint. The web mode's search step receives only the queries. The page's note for web mode reads: "Sends searches built from your topic and level to a web search engine, then your background, topic, format and preferences to the AI model for your account." The code's comment for step 1 says "topic only". See `requirements.md`, RESOURCES-Q-01.

What comes back: validated resource items (title, type, author, description, difficulty, estimated time, why recommended, prerequisites, access information, and a link for web mode). A link that was not in the search results is removed. If no usable results remain, the run returns AI suggestions with the note: "Web search returned no usable results, so these are AI suggestions. They were not checked against the web."

Failure: the action returns `{ ok: false, error }`. The form keeps its inputs ("Failed runs keep your inputs.").

## Connections to other apps

- None on the server. The resources are not written to any other app's data.
- A resource can be used by the person in other apps by copying it; no link is made.

## Open questions

- The search service's settings and its failure behaviour beyond the 25-second budget were not read.
- The web step 1 prompt's "topic only" rule was read from the code comment; the prompt text was not read in full.

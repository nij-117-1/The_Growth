# 137 Web Search: /general/web-search

Goal: get to a real page quickly to check a fact or find a source, with the link ready to use. No AI summary in between.

Is it achieving it: Partly. The form, filters, empty state, validation and error text were already clear. The weak spots were in the middle of the task.

## What was wrong
- While a search ran, the only visible text was skeleton cards. The "Searching the web…" line was screen-reader only, so nobody could see what was being searched. On phones the page scrolls to the results, which pushes the query out of view.
- A result's only action was opening it. To take one link you had to use "Copy links", which copies all of them.

## What changed
- The loading line is visible and names the engine and query: "Searching DuckDuckGo for “…”…" (role status). The skeleton cards stay.
- Each result has a "Copy link" button (aria-label "Copy link to <title>"), with a success or failure toast. Touch size comes from the built-in Button rule.
- `engineLabel()` in `types/index.ts` replaces three inline ternaries. The text is the same ("DuckDuckGo" or "SearXNG"). It has a test.
- `useWebSearch` also returns `sent` (the request in flight), so the loading line can name it.
- "Adopted design" comment added above `WebSearchPage`.
- Unchanged: the form, advanced filters, Load more, Copy links, empty, no-results and error states, the privacy note, server action, stored data (none). Nothing removed. No new dependency.

## Verified
- `npx tsc --noEmit -p .` in webui: 0 errors.
- `types/index.test.ts` with jiti: 8 of 8 pass.
- `shot.mjs` as qa137 at 1366 and 390, light and dark: no sideways overflow, no console errors.
- Live search in QA: DuckDuckGo blocks this server with a bot check. The error state shows the message, keeps the input, and offers "Try again". Loading line captured at both widths.
- Filled state: Playwright answered the search action with fake results (long title, long URL, empty snippet). Checked at both widths and both themes: 4 results with a Copy link each, the summary line, Load more adds 2 (6 total), no overflow at 390. The success toast was seen in one dark run only. The other runs checked too early, so it is not confirmed in every run.
- Existing spec `e2e/specs/general-web-search.spec.ts`: 6 of 6 pass. Note: the spec signs in with its own fixed account `e2e101`, not qa137. The spec was not changed.

## Not verified
- Real DuckDuckGo results and the SearXNG path (blocked here).
- Keyboard walk-through and screen reader.
- Contrast. The green result titles use the existing primary token; the open decision in report 001 applies.
- Load-more and copy behaviour on real data.

## Shared requests
None.

## Open decisions for the owner
- Not built: "check a claim". The user pastes a sentence and gets two or three sources labelled with what each says. It needs a model call, so it would need the data disclosure, AI labels and a regenerate action. Owner to say if they want it.
- Not built: a link from a result to the Reader app. It crosses into another app, so it was left out.
- The page says it keeps no search history. Any "recent searches" feature needs the owner's approval first, because it would change that promise.

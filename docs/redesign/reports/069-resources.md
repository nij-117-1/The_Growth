# 069 Resources (/learn/resource-suggestor)

Goal: take someone from "I want to learn X" to a short, ordered, checked list of where to start, with a clear next step after each run. Who: a learner who has a topic in mind and little time to hunt for material.

Is it achieving it: Partly. The form and result were sound, but the first screen gave a new user nothing to try, the form overflowed a 1366x768 window so the search choice was cut off, phones never showed guidance before the first run (the empty panel sits in the result column, which is hidden until a run exists), and one loading message covered two different processes.

## What was wrong
- No example to try: first use meant typing two topics and choosing a search mode.
- Desktop at 768px tall: the form scrolled inside its own panel and the search-mode cards were cut off.
- Phone: no explanation of what the page returns before the first run.
- Loading said "Finding resources… this can take a while" for both web and AI-only runs, which do different things.
- Search-mode cards were two tall boxes with hint text, which pushed the submit button down.

## What changed
- Example starts: three one-tap chips that fill the topic fields and format. They never run the suggestor. On phones they sit above the form; on desktop they sit in the empty result panel, so the form stays short.
- Empty state uses the shared `EmptyState`. It says what comes back (path summary, 5 to 8 ordered resources with reasons, time, level, access, next steps) and labels the example shape as an example.
- Search mode is a compact two-button switch (44px on touch). Pressed state is shown by border, tint and bold, in light and dark.
- Loading text names the real steps: web mode searches, then the AI picks from the results; AI-only mode writes from its own knowledge. Inputs stay on screen.
- Adopted-design comment added at the top of `ResourceSuggestorPage`.
- Unchanged: result cards, save and done, refine buttons, history, copy, download, regenerate, the AI disclosure notes, and stored data formats.
- New: `lib/starters.ts` (pure data), `lib/starters.test.ts`, `components/starters/ExampleStarters.tsx`.
- Spec `learn-resource-suggestor.spec.ts`: updated empty-state text, added an example-start test, and waits for the page to go idle before typing in two tests.

## What I verified
- Type check: `npx tsc --noEmit -p .` in `webui/` exits 0 with no errors.
- `node:test` for `starters.test.ts`: 3 of 3 pass (examples pass the form schema and use offered formats).
- Playwright, this spec, against 127.0.0.1:8120, run from the repo's `test_setup/`: 7 of 7 pass.
- QA account qa069, screenshots at 1366x768 and 390x844, light and dark: no sideways overflow.
- Chips and mode buttons measured at 44px high on a 390px phone.
- Flow: tapping an example fills both fields, the draft survives a reload, the AI-only run shows the loading text, and the error appears as a plain message above the button with the input kept.
- Filled states, with fake results injected into the QA account's browser storage: summary, start-here card, saved and done, next steps, history count "2 of 10". Desktop and phone.
- No hard-coded colours in new code. Browser console errors on my page: none.

## What I did not verify
- Real model output: QA model keys are dummy, so the success path was checked with fake stored data only.
- Keyboard walk-through and screen reader. Focus rings come from the shared Button, but I did not walk the page with a keyboard.
- Contrast was not measured (see open decision).
- Tablet width. History panel contents when filled were only checked as a count.
- The phone run logged a module-not-found error from `features/learning/trends/components/pages/TrendsPage.tsx` (another agent's work in progress). Not mine, not touched.
- The spec was first run from an older copy of `test_setup/` outside the repo; the final 7-of-7 run used the repo copy.

## Inventor notes
- Considered about 15 ideas. Chose the one-tap example as the sharp change, and the compact search switch with named loading steps as the simplification.
- Not built, for a later run: a path view where each resource is a numbered step you tick off across sessions. That needs a shared progress store, so it is out of this run.

## Shared requests
- `features/learning/explainer/hooks/usePersistedForm.ts`: the draft is applied after mount, so text typed before it loads is overwritten. Reproduced on the QA server: typing right after navigation gave "Python programming and basic statisticsFake Spreadsheet Basics". A fix would hold input until the draft has loaded, or merge it.
- `ExplainerPageShell` / `FormActions` (desktop): an error banner appears inside the scrolling form, and at 1366x768 it can push the search-mode switch out of view. Scrolling to the alert on desktop, as the phone layout does, would fix this.

## Open decisions for the owner
- Contrast of white text on the primary green (carried from 001-foundation; not measured here). The "Search & Suggest" button uses it.
- Whether the search-mode switch should stay visible on the first screen or move under "More options". I kept it visible because it changes what is sent to the model.

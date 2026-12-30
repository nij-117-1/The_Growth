# 046 Linguistic hub (/linguistic)

Status: done, with the checks listed below. Owner's QA account: qa046.

## Goal
The hub should answer one question: what do I do now? The learner should reach today's round in one tap, see that they are getting somewhere, and find any other tool when they need it. Today's page: partly. It works, but the main action is split, the progress is hidden, and the full tool list repeats the sidebar.

## What was wrong
- Two competing starts: a "N saved words are ready" banner and a separate "Start here" card.
- "All tools" repeated the sidebar as six card sections on desktop, pushing the start action down the page.
- The "Explore" section rendered with "0 tools" (its tool list is empty).
- No progress: nothing showed saved words, what is due, or what is known.
- The console showed a duplicate React key warning. Word of the Day and Sentence of the Day both use the tool id "generate".
- The pair and level settings sat above the start action.

## What changed
- One "Today's round" card: three plain steps (Review, Learn, Use it), a single primary button "Start today's round" (44px), and "Review N due" as an outline button when words are due.
- New "Your progress" strip: saved words, due now, known well (Leitner box 3 or higher, about a week between reviews), and a link to My Words. Counts are for the target language only. An empty state gives one real example (save "tienda").
- Pair and level block moved below the round: the existing pair notice, level Edit, and Add language pair.
- Desktop: the full directory is in a closed disclosure "Browse all 15 tools". Phones keep the compact list.
- Empty sections are dropped from the directory. Hub-only fix for duplicate keys: tools are keyed by href in the hub and in PhoneToolList.
- Shortcut tiles use the outline variant (were the bright theme secondary, low contrast with white text).
- New pure helper `lib/hub-progress.ts` with `hub-progress.test.ts` (4 tests, pass).
- Adopted design comment added at the top of the page.
- Unchanged: setup view for a new learner, all links and tool routes, the pair and level actions.

## Verified
- Screenshots at 1366 and 390, light and dark, for the empty words state and for the filled state (4 saved, 2 due, 2 known in qa046). No sideways scrolling; no console errors on the final build.
- Touch targets on phone: Start, Review, All saved words, Change, Edit, Add language pair are 44px or more.
- Keyboard: the disclosure opens with Enter; the start and review links go to /linguistic/today and /linguistic/words.
- `npx tsc --noEmit -p .` from webui: no errors (whole project).
- Unit test: `hub-progress.test.ts` 4 of 4.
- Playwright `linguistic.spec.ts` (5 tests) on the QA server: 5 of 5, run on the final code.

## Not verified
- AI error and success states: the hub calls no model.
- Screen reader and full keyboard walk-through of the new layout.
- Contrast was not measured. The green primary button (white text) is the same open question as in 001-foundation.
- Filled-state Playwright test: not added. It needs a paired account, and the e2e account must not change.
- Phone layout at 390 with a long goal text and a long language name was not checked.

## Data
- Fake data for qa046 only: a language pair (English to Spanish, A1) through the setup form, and five fake saved words written to `/tmp/opencode/qa/data/user-data/qa046/linguistic-words.json`. Real data was not touched.

## Shared requests
- `features/learning/components/ToolsCardGrid.tsx` keys cards on `tool.id`. Word of the Day (`features/linguistic/lib/word-of-the-day-tools.ts`) and Sentence of the Day (`sentence-of-the-day-tools.ts`) share the id "generate". The hub works around this. The proper fix is unique ids in those two registries (owned by those apps), or keying on href in the shared grid.
- `exploreTools` in `features/linguistic/lib/engine-tools.ts` is empty, so other pages that list the Linguistic sections still show an empty "Explore" heading. The hub hides it.

## Concurrent work seen
- `git status` shows changes in `language-profiles/` that I did not make: `LanguageProfilesManager.tsx` (modified), and new `CurrentPairSummary.tsx`, `present.ts`, `present.test.ts`. I did not touch them. My files are `page.tsx`, `HubNextSteps.tsx`, `PhoneToolList.tsx`, `lib/hub-progress.ts`, and `lib/hub-progress.test.ts`.

## Open decision for the owner
- Should "Known well" use box 3 (about a week between reviews, the current choice) or another threshold? It is one constant, `KNOWN_BOX`.

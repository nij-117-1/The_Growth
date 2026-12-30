# 070 Trends /learn/trends

Status: done (checked on QA with fake results; no live news or model in QA).

Goal: a person types a topic (or picks one), chooses a time window, and gets a short brief of what changed, with a link to each story. Main action: "Find latest news".

## What was wrong
- The first screen was a blank topic box and a generic "No news yet" with a sentence of instructions. No real example to try.
- On a 1366x768 desktop the form column scrolled, so the "Latest news only" option was cut off and the button sat low.
- Example topics were hidden behind sideways scrolling on phones.
- The topics you searched before were not offered, so a repeat check needed retyping.
- A result with one or two stories offered no next step, only a copy of the same search.
- The "Latest news only" checkbox was uncontrolled (`register`). In QA the box showed unchecked while the form value and the note still said "with latest news added". This was a real mismatch, not a display quirk.

## What changed
- Topic chips: your recent topics (from saved results, newest first, no repeats) replace the examples once you have history. Without history the four examples show, under "Try a topic".
- Empty state: a real example to try, "Try “Artificial intelligence” for the past week", which runs the search in one tap. Explains what the brief contains.
- Form is shorter: time windows in one row on desktop (2x2 on phones), shorter hints ("24 hours"), tighter checkbox text. Desktop now fits the checkbox and the button at 768px.
- Phone chips wrap instead of scrolling sideways. All touch targets are 44px.
- Checkbox is controlled by the form value (`Controller`), so the box and the note agree.
- Summary renders as one compact card (was two heavy cards). "Why it matters" uses the compact size (was the body size).
- A result with fewer than 3 stories offers "Too few stories? Search the past month" (or the next wider window). Before, it appeared only when there were none.
- New pure module `lib/recent-topics.ts` with `recent-topics.test.ts` (3 tests, pass).
- Adopted design comment added above `TrendsPage`.

Removed or changed on purpose: the example chips are no longer shown once there is history (they return only when history is empty). Nothing else is removed. Time-window hints now say "24 hours" instead of "The last 24 hours".

## Verified
- `node:test`: recent-topics (3 pass). Existing parse-news (6 pass) and types (5 pass) tests still pass.
- `tsc --noEmit`: no errors in the trends folder or the page route.
- Playwright `learn-trends.spec.ts` on QA: 5 of 5 pass (updated: empty-state text and button, exact-name matches for example chips).
- Screenshots at 1366 and 390, light and dark, after two rounds: empty, filled result (4 stories), thin result (2 stories), error (real "Unable to reach the SearXNG search server" message). No sideways overflow, no console errors.

## Not verified
- Real news and real AI summaries: QA has no search server or model key. Filled results are seeded fake data (example.com links).
- Keyboard walk-through and screen reader.
- Desktop history list: it sits under the form and needs scrolling inside the form column (see Shared requests).
- `news-search.test.ts` and `summarise.ts` untouched; `server-only` tests not run (known).

## Shared requests
1. `ExplainerPageShell`: on desktop the form column has a max height and scrolls inside itself (`lg:overflow-y-auto`). The saved-results list sits at the bottom of that column and is cut off at 768px tall. Consider letting the history go under the result on desktop, or sizing the column to its content.
2. Check other tools for uncontrolled `register` checkboxes whose box can disagree with the form value. The fix here is `Controller`. I did not audit other apps.

## Open decision for the owner
- Recent topics replace the examples once there is history. If you prefer examples always visible, the chips can show recent topics first and examples after, up to six.
- Not built: a "field watch" that re-runs your last topic on a schedule. It needs a background job and a notice, so it is a bigger step for a later run.

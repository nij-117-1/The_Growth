# 073 Next Topics (/learn/topic-suggestions)

## Goal
Help a learner decide what to study next, then take the next step: study it, break it down, or tick it off. Two questions share one page: "What next?" (a saved shortlist) and "Break down a topic" (ordered pieces of one topic).

Achieving it: Partly. The shortlist saves and ticks work, but the page opened on a long form, and the topic a person should study now was not named anywhere.

## What was wrong
- On desktop, the sticky tab bar covered the page description (seen at 1366).
- The "What next?" list opened below a full suggest form, so a returning user scrolled past it on phones.
- Nothing said which topic to study now. Results had no single next action.
- The empty first field gave no example to start from.
- The no-subject message said what to choose but not why.
- Loading showed only a button label; the wait was not visible.
- The breakdown tab repeated the page heading as its own h1.

## What changed
- Header: one "Next Topics" title with a compact tab switch (ToolTabsHub title style). Each tab has its own one-line description. The sticky bar is gone from this page.
- "Up next" card: the oldest topic not yet done, with Mark done, Study daily and Break down. It sits above the suggest form. A progress bar shows done of total.
- Example subjects as one-tap chips in the first field (they only fill the field; nothing is sent until Suggest).
- Visible loading state while suggestions are found (shared LoadingState), saying entries go to the AI model.
- No-subject card now says each subject keeps its own list, with Go to Learning.
- Empty list text gives an example of what suggestions look like.
- Breakdown tab: SubtopicLister uses hideHeading, so the hub owns the heading.
- Pure logic: lib/next.ts (nextUp, topicProgress) with next.test.ts (6 tests, node:test, passing).
- Adopted-design comment added at the top of TopicsHubPage.tsx.
- Spec learn-topic-suggestions.spec.ts updated for the new heading, empty text and chips.

## Kept
- All features: suggest, keep, add all, dismiss, search, sort, edit reason, tick, remove, clear done, breakdown, copy, listen, handoffs, reset.
- Stored data and the server actions are unchanged. The saved list and draft keys are the same.
- TopicHandoffs (also used by pareto-topics) and ExplainerPageShell were not edited.

## Verified
- Type check: `npx tsc --noEmit -p .` from webui, exit 0 (whole project).
- node:test: next.test.ts 6 of 6 pass; topics.test.ts still passes.
- Playwright (QA server, account e2e197 from the spec): learn-topic-suggestions.spec.ts 6 of 6 pass.
- QA account qa073 (fake data: 4 topics, one ticked, one subject):
  - Screenshots at 1366 and 390, light and dark: no sideways overflow, no console errors.
  - Fake suggestion batch restored from the draft: Suggested (AI-generated) card and Add buttons look right at 390.
  - Mark done on the Up next card: "2 of 4 done", Up next moves to the next oldest topic.
- QA data for qa073 was re-seeded after the test click.

## Not verified
- Real AI suggestions, the Add and Add all flow, and the breakdown results (no model in QA).
- Keyboard walk-through, screen reader, 1024 tablet width.
- Contrast of white on the brand green (see open decision).
- The Reset control on the breakdown tab: on desktop it is an icon alone above the form, and the row above it is empty. Left as is.

## Shared requests
- ToolTabsHub (no title): on desktop the sticky tab bar covered the page description. Pages that do not use the title style need the description to sit above the sticky offset. Not edited here.

## Open decision for the owner
- White text on the primary green (Mark done, Suggest topics) is about 3:1 in the notes from the foundation run. Darkening --primary would fix it across the app.

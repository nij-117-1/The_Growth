# 001 Foundation: shared page pieces

Goal: every app gets the same clear header, states and phone behaviour, with no change needed in app code.

## What was wrong
- Session picker pages had two large headings, a long description and a table for one row.
- On phones "All sessions" cut the navbar title to one letter.
- Page headers differed in size; the PageHeader icon squeezed the description on phones.
- Small and icon buttons and tab rows were under 44px on touch screens.

## What changed
- Session list: one heading; the last opened session is first with "Continue"; cards replace the table (no column headers); loading skeleton and notice restyled.
- "All sessions" is an arrow icon on phones (same accessible name).
- PageHeader, classic ExplainerPageShell header: same title size and divider; token colours.
- ToolTabsHub without a title: compact switcher like the titled one.
- ChatTranscript: clearer empty state.
- Button (sm, icon sizes) and TabsList: 44px minimum on touch screens below 1024px; a caller's own min-size class still wins.
- New `features/common/components/states.tsx`.
- Unchanged: props and behaviour. `SessionList` gained an optional `title`.

## Verified
- TypeScript: no errors in the folders touched.
- Screenshots at 1366 and 390 (some dark, one tablet): no sideways scrolling.
- Playwright on 13 consumer specs: 78 of 79 passed first time; the one failure was at sign-in and its spec passed on rerun.

## Not verified
- `states.tsx` is not used by any page yet, so not seen on screen.
- Filled chat transcripts and filled results (no model in QA), screen reader, keyboard walk-through.
- Every consumer of the Button and tab change; dense rows of small buttons may now wrap on phones.

## How to use the shared pieces
- Title block: `<PageHeader icon title description actions />`. One per page.
- One focused activity: `<FeaturePage header aside asideLabel>`.
- Form and result: `<ExplainerPageShell title description form result busy busyLabel hasResult onStop />`; `layout="workspace"` for chat-like apps.
- Saved sessions: `<ToolSessions toolId label picker title description>`. Pass `title` and do not add your own h1 on the list.
- States: `<EmptyState icon title action>example</EmptyState>`, `<LoadingState label="Writing your puzzle" />`, `<ErrorState message onRetry />`.
- Related tools as tabs: `<ToolTabsHub basePath tabs title />`.
- Do not add your own 44px classes to `Button`; it is built in (not for `xs` and `icon-xs`).

## Shared requests
None from this task.

## Open decision for the owner
White text on the primary green looks to be below 4.5:1 contrast (not measured). Darkening `--primary` in `globals.css` would fix it everywhere but changes the brand colour, so it was left.

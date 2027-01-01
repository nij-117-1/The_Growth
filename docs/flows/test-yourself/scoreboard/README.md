# Scoreboard (`scoreboard`)

## Summary

The Scoreboard keeps the numbers that matter for the person's goal, such as a race time, a mock-exam percentage or hours of focused practice. For each number (a "measure") the person records results over time, and the page shows the personal best, the latest result, the change since the last result, a chart and the full history. A measure can show progress towards a target. All results can be downloaded as a CSV file.

Short terms:

- **Path**: the goal the person is working towards, made in My Path. The Scoreboard works for the active path only. Its page description says "The numbers that matter for: [goal]".
- **Measure**: one number to track, with a name, a kind (a number, a time or a percentage), an optional unit, a direction ("Higher is better" or "Lower is better") and an optional target.
- **Result**: one recorded value for a measure, with a date and an optional note.
- **Personal best**: the best result so far for the measure, in the measure's direction.
- **Pack**: the field a path belongs to (Medicine and health care, Sport and fitness, Any other field). It decides the starter measures offered and the safety line shown at the bottom of the page.

## Where it is reached

- **Navigation board**: the Test yourself category, group "Check", item "Scoreboard" (`webui/src/features/navigation/lib/app-categories.ts`).
- **Every URL**:
  - `/test-yourself/scores` (the only page route).
- **Redirects from old addresses** (permanent, in `webui/next.config.ts`):
  - `/path/scores` and `/path/scores/...` go to `/test-yourself/scores`.
- **Page title**: "Scoreboard | My Path" (`webui/src/app/(authenticated)/test-yourself/scores/page.tsx`). The on-page heading is "Scoreboard".
- **Loading and error states**: `scores/loading.tsx` and `scores/error.tsx` in the same folder.

## Sub-apps, tabs, and modes

- **Sub-apps**: None.
- **Tabs**: None.
- **Modes**: None. The page shows the measures as buttons, and the chosen measure's details.
- **Shared data**: the data is the same store as My Path's scores (`path.scores`). Results added here are recorded in the activity log (see architecture).

## Access

- The page calls `validateIdentity()` (in `scores/page.tsx`). A person who is not signed in is stopped there.
- The layout (`webui/src/app/(authenticated)/test-yourself/layout.tsx`) also checks sign-in.
- Without an active path, the page shows the "First, choose where you are heading" state, with a link to "Make my path" (`/path/map`).
- The model is not used by this app. No AI calls were found in the Scoreboard files.

## Exits and outcomes

- **Make my path** (empty state): goes to `/path/map` to make a path.
- **Add measure**: opens the measure form and the starter list.
- **Change measure or target**: opens the measure form for the chosen measure. The unit cannot change after it is made.
- **Delete measure** (two taps): deletes the measure and all its results.
- **Add a result** (the form beside the chart): saves a result. "Saved. That is your new personal best." appears when it is one.
- **Edit** (on a history row): changes one result. **Delete** (two taps) removes it.
- **Download all results (CSV)**: downloads `scoreboard-[date].csv` with all measures and results.

## Open questions

- The starter measures are listed for each pack in `webui/src/features/path/scores/lib/values.ts` and are copied into the flow document. The page offers them only to a path of that pack.
- Nothing was run in a browser. Screen text and behaviour were read from the source files.
- The chart's accessible description is built from the first and last results; how it reads to a screen reader was not tested.

## Index

- [architecture.md](architecture.md): parts of the app, request path, server actions.
- [flow.md](flow.md): the pages in order, with the on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the saved records and their fields.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related apps: [Challenges](../challenges/README.md), [MCQ Generator](../mcqs/README.md), [Mastery](../mastery/README.md).

# 066 Maps & Skills (/learn/knowledge-map, /learn/knowledge-map/[id])

Goal: a learner grows a knowledge map from what they know, sees where their knowledge runs out, and acts on the gaps. Is it achieving it? Partly. The editor does the work well. The hub and the first step of a new map did not make the next action clear.

## What was wrong
- Desktop hub: the sticky tab bar sat over the page description, so the second line was cut off.
- Hub with maps: the new-map form filled the first screen, and the list of maps started below it.
- Map cards showed a name and a date only. Nothing showed progress.
- Empty hub: three example chips, with no picture of what a map is.
- New map: the hint said "Add subtopics", which is an AI tutor chip, not a button. On phones the only start button sat in the overview sheet, which is hidden, so the first step was unclear.
- Phone map toolbar: the "More" button wrapped onto a line of its own.

## What changed
- `MapsHubPage`: uses the shared titled `ToolTabsHub` header (title and the tab's description on the left, switcher on the right). The overlap is gone.
- `KnowledgeMapListPage`: cards show "N points: X yours, Y to explore", a progress bar, and the last update. Newest first. With maps, the new-map form is one compact row. Empty state: "Your first map" with a fixed picture of a small map (decorative), three numbered steps, and the example chips.
- `actions/maps.ts` and `types`: the list summary adds `points` and `toExplore`, counted on the server with `coverage()`. Stored data is unchanged.
- `lib/hub.ts` (new, pure): sort, percentage, and label. `lib/hub.test.ts`: 7 checks.
- `KnowledgeMapEditor`: a blank map shows a "Start with what you already know" card with one button, which opens the root point (desktop side panel or phone sheet). The hint text now matches. On phones, "More map actions" moved beside the title. "Adopted design" comment added.
- `MapOverview`: progress bar. Its "Write what you know" button shows only when the root has notes, because a blank map has the card instead.
- `test_setup/e2e/specs/learn-knowledge-map-id.spec.ts`: the first-run test checks the new card and its button.

Kept: create, study import, delete with confirm, rename, map and outline views, select and group, find, tidy up, tutor, summary, guide, and save and conflict handling. Nothing was removed.

## Verified
- `npx tsc --noEmit -p .` from `webui/`: exit 0, no errors.
- `lib/hub.test.ts` with `node:test`: 7 of 7 pass.
- QA account qa066, fake data (two filled maps, one empty map): screenshots at 1366 and 390, light and dark. No sideways overflow, no console errors.
- Clicked the empty-map button on both widths: the point panel opens (desktop aside, phone sheet).
- Existing specs for this app (three files, against 127.0.0.1:8120): the last full run had 16 passed, 2 skipped, 4 failed. The 4 failures were all the QA session expiring mid-test (redirect to /login), not the page. Re-running those 5 tests after re-sign-in: 5 of 5 passed. The first-run test was updated for the new card. The tab switch was re-checked by hand: `?tool=skills` updates and the tab selects.

## Not verified
- Keyboard walk-through and screen reader on the new card and cards. Checked by reading only: standard buttons and links with the usual focus ring.
- Filled AI paths (tutor, summary, expand). No model in QA.
- Tablet width (768). Contrast of the progress bar and dashed branches was not measured.
- The full-screen phone map after the toolbar move was not re-screenshotted. The move only changes the header.
- The QA session expired during the run and was signed in again. One spec failed on a `/login` redirect (sign-in, not this page).

## Shared requests
- `ToolTabsHub` without `title`: its sticky bar (top: navbar height plus 4.5rem) covers the page's own heading and description at 1366 when the page has its own header above it. This app now passes `title` instead. Other hub pages with their own header may have the same overlap. A shared fix would measure the header or use the titled style.

## Open decisions for the owner
- The "Start from something you studied" button stays inline with the new-map form. It could move under the list once maps exist.
- The Skill Trees tab shows `SkillTreeListPage` (owned by the skill tree task). Its content was not changed or reviewed here.

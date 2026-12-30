# 079 Learn hub and all tools (/learn, /learn/tools)

Goal: a learner opens /learn to start studying, and finds the right tool in a few taps. Partly achieved before: the hub was a setup form with no next step, and the tools page was a long list of tall cards with a second pill row of group jumps.

## What was wrong
- /learn showed only the subject picker. Once a subject existed, nothing said which one was active or what to do next.
- The "Next step" buttons sat at the bottom, below the picker, where they were easy to miss.
- /learn/tools repeated navigation: the goal chips and a pill row of group jumps looked alike.
- The tools were tall cards (about 19 tools, about 2000px tall on desktop), so the page was long to scan.
- The finder did not say which subject the AI would use as background.

## What changed
- /learn: a start card at the top. With a subject: "Studying now", the subject name, and the primary action "Find a learning tool". Without one: three steps and "Choose a subject", which jumps to the picker (#subjects).
- /learn: "Pick up where you left off" lists up to three recent pages from this device (localStorage, the existing recent-routes store). It is hidden when there is no history and never lists the finder.
- /learn: the picker is unchanged, moved below the start card and wrapped in a #subjects anchor.
- /learn/tools: one line says which subject the tools use, with "Change subject", or, with none, invites one.
- /learn/tools: the directory is compact rows, two columns from md. The jump-link row is now plain links labelled "Jump to a group" (same feature, lighter look).
- /learn/tools: the search field label is visible on phones (it was screen-reader only).
- Search logic moved to a pure module (tool-search.ts) with a node:test file.
- New files: learn/RecentLearning.tsx, learn/tools/ToolDirectory.tsx, learn/tools/tool-search.ts and its test.
- Removed: nothing. The shared ToolsDirectory and ToolsJumpBar are still used by the linguistic, tools and utilities hubs, so they are untouched.
- Adopted design comments are at the top of learn/page.tsx and ToolsSearchDirectory.tsx.

## Verified
- Pure search: tool-search.test.ts, 5 tests, all pass (node:test via jiti).
- TypeScript: whole project 0 errors (npx tsc --noEmit -p .).
- Screenshots (QA account qa079, no subject, then a filled account with a subject and recent pages): /learn and /learn/tools at 1366 and 390, light and dark. No sideways overflow, no console errors.
- Playwright on the QA server: learn-tools.spec.ts 8 of 8 pass (2 new); learn.spec.ts 6 of 6 pass (1 new).
- Touch targets 44px on phones for chips, links, search and buttons; visible focus rings on new controls; tokens only.

## Spec changes (test_setup/e2e/specs)
- learn-tools.spec.ts: status locator now targets the finder's p[role=status]. Two new tests: subject line, and jump links.
- learn.spec.ts: a new test for "Pick up where you left off". The add-subject steps scope "Next" and "Skip and add" to the dialog, and the card checks wait 30s. On the dev server the Next.js dev-tools button also matches "Next", and the card took about 15s to appear after "Skip and add" (measured on qa079).

## Not verified
- Keyboard walk-through and a screen reader pass.
- Tablet widths (768 to 1023) beyond the shared rules.
- Hub with several subjects, and a finder with a very long subject name (the name wraps but is not checked at 390).
- Error state: these pages make no AI calls, so there is no model error to show.
- The primary green button under white text is below 4.5:1 (see the open decision in 001).

## Shared requests
- Optional: adopt the compact row style in ToolsDirectory for the linguistic, tools and utilities hubs, so the look matches. Not needed for this app.
- Optional: MasterSubjectPicker: the new card took about 15s to show on the dev server after "Skip and add". Worth checking the reload path (the picker reloads on the change event). This may be dev-server latency.

## Open decisions for the owner
- Should "Recently opened" also appear on /learn/tools, or only on the hub? It is on the hub only for now.
- Should the goal chips wrap on phones instead of scrolling sideways? They scroll with a cut-off chip as the cue.

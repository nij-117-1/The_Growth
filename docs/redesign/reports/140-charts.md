# 140 Charts (/general/charts)

Status: done, with the AI success path and filled AI results unverified (no model in QA).

## Goal
Turn pasted numbers into a chart the person can download or paste into a web page. People arrive with a table or a few numbers and want a picture of them, quickly and without sending data anywhere they did not choose.

Is it achieving it: Partly. Every chart needed an AI call, so it needed a model profile and sent the data to one, even for a plain bar chart of three numbers.

## What was wrong
- The only way to draw a chart was "Generate chart", which calls an AI model. No model, no chart.
- The main button, the description of what the AI receives, and the optional code editor were all in one long form.
- The empty result said "No chart yet" with a generic instruction, no example of what to paste.
- No way to choose the chart type except by typing it in the request.
- Each result looked the same whether the AI or the browser made it.

## What changed
- "Draw chart" builds the chart in the browser from the pasted numbers. Nothing is sent to a model. New pure parser and builder in `lib/draw.ts`.
- Accepted input: a table with headings in the first row, a table without headings, "Jan 12, Feb 19" on one line, or one "label number" per line. Errors name the row and the cell.
- Chart type picker (Bar, Line, Doughnut). It is saved with the draft. The examples set it too.
- "Ask AI (optional)" is a separate section below the draw button. Its buttons are now "Generate with AI" and "Update chart with AI" (renamed from "Generate chart" and "Update chart").
- Redrawing keeps the previous chart in "Earlier versions" first.
- Result card says "Drawn in your browser. No AI was used." for drawn charts. The AI disclaimer stays for AI results.
- Empty state shows the real example input to paste.
- Phone: after a draw the page switches to the chart. The back button says "Edit data" and the result link says "View chart" (props on the shared shell, no shell edit).
- Removed: nothing. The AI feature, history, code editor, downloads and "Start a new chart" are unchanged.
- Added `// Adopted design (design-lab, 2026-12-30). Differs on purpose: ...` above `ChartsPage`.

## What I verified
- Unit tests: `lib/draw.test.ts` 15 of 15 pass; `lib/document.test.ts` 22 of 22 pass (plain jiti).
- Type check: no errors in the charts folders. The project has 12 error lines in other folders (other agents' work).
- QA screenshots at 1366 and 390, light and dark: empty, drawn, and bad-input states. No sideways overflow. No console errors.
- Bad input shows a plain message under the button; the text is kept.
- With the dummy model key, "Update chart with AI" shows the settings message and keeps the drawn chart.
- Earlier versions lists the drawn charts, newest first.
- e2e `general-charts.spec.ts` (9 tests, updated for the new labels, plus 3 new tests for draw, bad input and chart type): 8 of 9 passed in the last full run. The one failure was a sign-in redirect to /login. Each failing test passes when run alone, and the Line test passed alone.

## What I did not verify
- AI success path, filled AI results, and the "Earlier versions" restore on a phone.
- Screen reader and a keyboard-only walk through the chart type group and the draw flow.
- Contrast of the primary green with white text (same open item as report 001, not measured).
- `generate.test.ts` does not run under plain jiti: it imports `@/features/ai/lib/llm` and the alias does not resolve. It is not caused by this change; the import is in `generate.ts`, which I did not edit.

## Shared requests
- Phone navbar truncates the title "General · Charts" to "General · Ch…" (shared navbar, not changed).

## Open decisions for the owner
- Draw is now the primary action and AI is optional. Say if you want AI back as the default.
- The preview and the HTML download still load Chart.js from the jsDelivr CDN, as before.
- "Draw from data" replaces the chart on the page; the old chart stays in Earlier versions.
- The e2e spec signs in as `e2e092`, which is shared and was dropping sessions during this run. I ran it as `qa140` and switched the name back. Say if the spec should use a dedicated account.

## Git note
A commit `1b4bac9` ("uihu", git user nij) landed during this run and contains most of these changes. I did not commit. Still uncommitted: two lines in `ChartsPage.tsx` (`backLabel`, `resultLabel`) and the spec file.

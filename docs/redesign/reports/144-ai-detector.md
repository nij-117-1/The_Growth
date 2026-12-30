# 144 AI Detector (/general/ai-detector)

## Goal
Someone pastes a text they wrote or received and wants to know how AI-like it reads, why, and
what a more natural version looks like. Success is an honest estimate they can act on, with the
rewrite and copy in reach. The page says detection is an estimate.

Achieving it: Partly. The empty state, one "Check text" action, loading and stop controls, the
rewrite with copy and download, and before/after scores were already there. The weak part was the
"why": flagged patterns were a collapsed list of notes, so the person could not see which words in
their own text caused them.

## What was wrong
- Flagged phrases were not shown inside the text they came from.
- "Fill in an example" was disabled once text was typed, with no reason given.
- No adopted-design note, so a later review could undo the layout by mistake.

## What changed
- New `lib/highlight.ts`: marks flagged phrases inside the checked text. Only phrases that appear
  word for word are marked (a quoted phrase in a note is preferred). Free-text notes that do not
  match stay in the list. Pure logic, no new dependency.
- New `components/results/MarkedTextCard.tsx`: "Your text, with flagged phrases marked", under the
  estimate and in "Why these scores" after a rewrite. Real `<mark>` elements, theme `warning`
  token, focusable scroll region. Hidden when nothing matches.
- `AiDetectorResultPanel.tsx`: the example button keeps its rule (never replaces typed text) and
  says why it is off.
- `AiDetectorPage.tsx`: "Adopted design (design-lab, 2026-12-30)" comment on the main component.
- Spec: two new tests (example hint; saved result marks phrases). Existing tests unchanged.
- Unchanged: prompts, server actions, draft key and format, rewrite flow, login form, shared shell.

## Verified
- qa144 with fake stored results, 1366 and 390, light and dark: detect and rewrite states. No
  sideways overflow, no console errors. Marks read clearly in both themes.
- `lib/highlight.test.ts`: 8 of 8 pass (`node:test`). Three older ai-detector suites pass.
- `tsc --noEmit`: no errors in `ai-detector`; 12 errors exist in other folders.
- Playwright spec: the page-load, example-hint and marks tests passed in runs where sign-in worked.
  Sign-in redirects timed out in some runs (machine load about 16); that happens before this code.

## Not verified
- Error state with a real model call: in QA a Check request did not return within 7 minutes, so no
  error banner was seen.
- Real model output: matching depends on the model quoting the phrases it flags. QA data was fake.
- Phone result page with real data; 44px targets checked by reading code only.
- Keyboard walk-through, screen reader, and measured contrast of the marks.

## Shared requests
None.

## Open decisions for the owner
- The rewrite is framed as "Make it sound more natural" and aims to lower the AI score. It is
  labelled as AI-written, but the page does not say what a lower score means. Keep, or reframe?
- If the model should quote its flagged phrases, `lib/prompts.ts` would need a change. That alters
  model output, so it was not made.

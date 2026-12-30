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

## Re-run (2026-12-30, paused)
Status: PAUSED after the machine went over its CPU limit. Remaining: phone and keyboard checks noted below. Resume after go-ahead.

Spec `general-ai-detector.spec.ts`
- Account changed from e2e091 (not on QA) to qa144.
- Last run: 7 of 7 passed.

Error state (changed, and checked on QA)
- In the earlier run a Check did not return for 7 minutes. This time a Check with the dummy key showed the plain error within about 4 seconds: "The check did not finish. Your text is kept, so try again." The text stayed in the box, and the error sits above Check text.
- Safeguard added: `actions/run.ts` now waits at most 90 seconds for one model check (`lib/with-timeout.ts`). Past that, the same plain error shows and the text is kept. The request itself is not cancelled. `lib/with-timeout.test.ts`: 4 of 4 pass with the plain command.

Verified (QA, qa144, fake stored result)
- Marks contrast: text on a mark is 6.68:1 in light and 4.90:1 in dark. Both pass WCAG AA for normal text.
- Phone 390: the marked result sits behind "Result ready · View last result". Tapping it shows the marks. After tapping, every button and link is 44px or taller except the skip link, which is 1px until focused. No sideways overflow.

Not verified
- Real model output: matching still depends on the model quoting the flagged phrases.
- Keyboard walk-through of the result page and screen-reader reading of the marks.
- The phone result screenshot was taken but not yet looked at.
- Type check: run before the latest edits. Re-run `npx tsc --noEmit -p .` after go-ahead.

Shared requests
- None for this app. The repo-wide jiti `@/` alias request is in report 145.

### Resumed (2026-12-30)
Status: done, except real model output and a screen-reader walk-through.
- Type check: no errors anywhere in webui.
- Phone result (390 wide, after View last result): the flagged phrases are highlighted in the text, with the list of flagged patterns above and the rewrite controls below. The sticky header overlaps the top of the full-page capture; that is a capture artifact, not checked as a scrolling bug.
- Screen reader: not run.

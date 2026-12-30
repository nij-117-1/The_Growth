# 142 Live Transcription (/general/live-transcription)

## Goal
Let someone record speech, read it as it arrives, and turn it into notes. Success means the first recording takes one tap, the recording state is always clear, and finished notes lead to a next step.

## Achieving it today
Partly. Before this run, the first recording took two taps (New session, then Record). A disabled Record gave no reason next to it, and the empty state was an icon with a sentence. The page title was a separate hand-written block, not the shared PageHeader.

## What was wrong
- Record only appeared inside a selected session, so the first recording needed "New session" first.
- Record was disabled when transcription was not set up, with the reason only in a banner at the top.
- The empty state used a generic icon and no example of the result.
- The page title used its own markup, unlike the shared header in other apps.
- The active session in the list used the global accent colour, which reads loud beside the green brand.

## What changed
- Empty state: a "Start your first recording" card with Record. Record creates the session and starts recording in one tap. "Create a session" stays as a secondary link to name it first.
- Labelled example ("Example, not your data") shows two sample lines and sample notes.
- New pure helper `lib/record-hint.ts`: says why Record is blocked (not set up, another session recording, still loading). The reason sits next to the button and is linked with aria-describedby.
- Stop toast now names the next step: "Generate notes when you are ready."
- Title block uses the shared `PageHeader` with a clearer one-line description.
- Active session uses a primary tint and ring instead of the accent fill.
- Adopted-design comment added above `LiveTranscriptionApp`.
- Kept: all props, saved data format, delete with confirm, rename, copy, download, notes generation and its privacy line, unsent-clip handling, one-tab recording lock.

## Verified
- `lib/record-hint.test.ts` (node:test, 4 tests): pass.
- `tsc --noEmit`: no errors in the live-transcription folders or page-header.
- Screenshots (QA account qa142, seeded fake sessions) at 1366 and 390, light and dark: no sideways scrolling, no console errors from this page. Empty state and filled state both checked.
- Phone: Record, Stop, session toggle and icon buttons are 44px.

## Not verified
- Actual recording, microphone permission and upload: no microphone and no transcription model in QA, so Record stays disabled there. The "Record with a configured model" path is untested.
- Notes generation with a live model (the error state is only seen via code).
- Keyboard walk-through and screen reader on the new empty state.
- Playwright spec `general-live-transcription.spec.ts`: updated to qa142, with a new empty-state test (skipped when the account has sessions). Last full run: 2 passed, 1 skipped, 5 failed. The failures were sign-in redirects timing out (20 s) on the shared QA dev server during other agents' compiles, plus one timeout on a click after sign-in. None were assertion failures on this page. A clean rerun is still needed.

## Shared requests
None.

## Open decisions for the owner
- Should the Record button in the empty state start recording straight away (as built), or ask for a name first? The name can be edited afterwards.
- The QA seed file `/tmp/opencode/qa/data/user-data/qa142/live-transcription.json` (fake sessions) was added for filled-state checks. Remove it if not wanted.

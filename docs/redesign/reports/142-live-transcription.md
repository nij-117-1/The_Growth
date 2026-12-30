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

## Re-run (2026-12-30, paused)
Status: PAUSED. The machine went over its CPU limit, so heavy runs stopped. Remaining: the notes error check (below). Resume after go-ahead.

Spec `general-live-transcription.spec.ts`
- Account qa142 (already on QA). A new `clearSessions` step in beforeEach deletes this account's own sessions, so the empty-state test runs on a clean account instead of being skipped. Titles can repeat, so it counts delete buttons, not names.
- Last full run: 7 passed, 1 skipped (microphone test: Record is not set up on QA, so the test skips itself).

Changes
- Record was `disabled` when blocked, so keyboard users could not focus it and never reached the reason. It now uses `aria-disabled` with a guarded click, in both places (empty state and selected session). The reason stays linked with aria-describedby. Checked on QA: Record is focusable, has the description, and is reported disabled.
- Record's focus ring: the shared Button draws its focus ring at 50% alpha (1.70:1 on white). Both Record buttons now use the full ring token (3.05:1).

Verified (QA, this re-run)
- Phone 390: Record and New session are 44px tall. No sideways overflow.
- Desktop: Record is 36px tall (desktop size, not a phone target).

Data changes (QA only, account qa142)
- Deleted the earlier seed file `live-transcription.json` (fake sessions) when I reset the account.
- Wrote a new fake session "QA planning seed" (2 segments, no notes) for the notes check. Remove it if not wanted.

Not verified
- Notes error state: the seeded session shows and Generate notes is enabled, but I had not pressed it when the run stopped.
- Recording, microphone permission and upload (no microphone or model in QA).
- Screen reader walk-through.
- The shared Button's focus ring on "Want to name it first?" was not measured.
- Type check: run before the last two edits. Re-run `npx tsc --noEmit -p .` after go-ahead.

Shared requests
- None for this app. The repo-wide jiti `@/` alias request is in report 145.

### Resumed (2026-12-30)
Status: done, except recording with a microphone and a screen-reader walk-through (no microphone, model or screen reader in this sandbox).
- Type check: `npx tsc --noEmit -p .` reports no errors anywhere in webui.
- Notes error state (qa142, fake seeded session with two segments): Generate notes goes to a loading state and then shows the role="alert" message "Notes could not be generated: Add a model profile in Settings > AI, or ask an admin to configure a shared key. Your transcript and any saved notes are unchanged. You can try again." It appears within about 3 seconds with the dummy key. Phone notes state not separately captured.
- Accessible names and descriptions were checked through Playwright role queries (Record with description record-hint), not with a screen reader.

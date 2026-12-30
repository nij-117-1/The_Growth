# 143 Text to Speech (/general/text-to-speech)

## Goal
Someone pastes an article, note or draft and listens to it in their device's voice, while doing something else. They need to start quickly, know how far it has got and how long is left, and replay what they heard. Recent readings are kept in their account.

Is the page achieving it: Partly. Reading aloud works and the controls are clear, but once playback starts the text box gives no sign of where the voice is, the empty state has nothing to try, and there is no sense of how long it will take.

## What was wrong
- Empty box: a placeholder and a disabled button, with no example to start from.
- While reading: one line "Speaking part 2 of 5" and nothing else. The person cannot see which passage is being read or jump back to one.
- No time estimate, so there is no sense of how long a long text will take.
- Recent card: the empty message is plain and the header spacing on phones looks loose (not changed; see below).

## What changed
- "Following along" list under the controls while speaking or paused. The passages are the ones the voice reads (same split as `toSpeechParts`). The one being read is highlighted with `aria-current="step"`; tapping a passage starts reading from there. Each row is at least 44px.
- The status line adds an estimate: "about 1 min 8 s left (estimate)". It uses about 150 words a minute, scaled by speed.
- Empty box shows two sample texts ("Morning note", "Short passage") as buttons. They only appear while the box is empty, so typed text is never replaced.
- New pure module `lib/follow.ts` (estimate, duration format, samples) with `lib/follow.test.ts` (6 tests, node:test).
- Spec `general-text-to-speech.spec.ts`: one new test for the sample flow.
- Adopted design comment added above `TextToSpeechPage`.
- Unchanged: all existing controls, labels, Ctrl+Enter, history actions, storage format, server actions, the 4000 character limit, and the login form.

## What I verified
- `node:test`: `follow.test.ts` 6 of 6 pass; `history.test.ts` still passes.
- `npx tsc --noEmit -p .`: clean for my files. The only errors are stale generated `.next` route types for `tools/brain-dump` (another app).
- QA screenshots (account qa143) at 1366 and 390, light and dark: empty state, sample filled, speaking state, multi-passage list (8 passages), and the error state. No sideways scrolling; no phone target under 44px in the new controls.
- Tapping passage 3 of 8 moved reading to part 3 and updated the estimate.
- Headless Linux has no speech voice. The real browser path shows the existing "could not read this text aloud" alert with the text kept. The speaking screenshots use a stub `speechSynthesis` injected only in the QA script; the app code is not changed.
- Playwright `general-text-to-speech.spec.ts` with `--retries=2`: 4 passed first time, 3 passed after retry (exit 0).

## What I did not verify
- Real voices: how the highlight and time estimate match what a person hears. The estimate is a rough word-count figure.
- Screen reader announcements for the list and highlight; keyboard walk-through of the list.
- Pause and Resume with a real engine on iOS Safari or Android (the stub never ends an utterance).
- Recent card header spacing on phones (left as it was).

## Test notes (not caused by this change)
- The shared `signIn` helper (20 s) often times out on the QA server: the login form submits as a plain GET before React hydrates (the URL carries the username and password). This affected all specs on this page on the first attempts. The login form is not changed, as asked.
- The first-run test sometimes misses its "Nothing read yet" text on a slow load; it passed on retry.

## Shared requests
None. No shared file was edited.

## Open decisions for the owner
- Should the estimate say "about" at all, or should it wait for a measured pace from the real voice?
- Should long texts be split into a queue that survives page changes (not built; playback stops when you leave the page, as before)?
- The login form submits as a GET before hydration on the QA server. Worth a look by whoever owns sign-in.

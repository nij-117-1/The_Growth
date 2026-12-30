# 116 Emotion Check-in (/personal/feel/check-in)

## Goal
Someone who has a feeling names it (feeling word, strength, optional situation and need) in about a minute, saves it, and gets a useful next step. Over time they can see what they have logged. Today's page: Partly. The form works and saving, deleting and the safety note all work, but the empty history had no way in, repeat check-ins took every step again, and the history showed no sense of progress.

## What was wrong
- The empty history was only a sentence. Nothing to press.
- Before saving, the person could not see what would be saved beyond the disabled button.
- A check-in of a feeling you have often had took the same taps each time (family, word, strength).
- The history list was a bare list with no summary.
- The selected "need" chip used the blue secondary variant. Every other selected chip is green.
- Starting state: CheckIn.tsx already had uncommitted edits from an earlier pass (save hint, next-steps links, adopted-design comment). I kept them and built on them.

## What changed
- "Same as last time: <word>, <strength>" button above the feeling chips, shown while the form is empty. It fills feeling and strength only; the situation and need are left blank because they change.
- Empty history: a "Use this example" button fills the example (Nervous, medium, before a meeting, need clarity). Nothing is saved until the person presses Save.
- Save line names the choice: "Saving: Calm, Peaceful, medium." (before, it only said to choose a word).
- History summary: "N saved · N in the last 7 days · most often <family>".
- Selected need chip now uses the primary variant, matching the other chips.
- New pure logic: lib/checkin-summary.ts (summary and repeat values), with lib/checkin-summary.test.ts (5 tests, node:test).
- page.tsx passes asOf (server clock), so the summary is the same on server and client.
- Adopted-design comment updated to list these differences.
- Kept: all save, delete, delete-all, safety note, matched action, next steps and "not sent to any AI" line.
- Nothing removed or merged.

## What I verified
- `npx tsc --noEmit -p .` in webui: no errors (whole project, before and after the last edit).
- `node -e "require('jiti')(process.cwd())('./src/features/gym/feel/lib/checkin-summary.test.ts')"`: 5 of 5 pass.
- QA account qa116 on 127.0.0.1:8120, at 1366 and 390 wide, light and dark: screenshots read. Sideways overflow 0 px in every run. No console or page errors.
- Flows run in a script: example fills the form; save; second entry; repeat button appears; save line updates.
- Cleared qa116's own fake check-ins with the two-tap Delete all, then checked the empty state and example.
- Spec personal-feel-check-in.spec.ts: added one test (save line, summary, repeat). Run twice: the new test passed both times. The other failures were sign-in timeouts on /login in the shared helper, not page assertions (2 failures in run 1, 1 in run 2, a different test each time).

## What I did not verify
- Screen reader announcements for the new save line and summary (the save line sits inside the existing aria-describedby hint).
- Contrast: white text on the primary green (the same open issue as report 001). The "Afraid" chip looked lighter in one screenshot, likely the hover state after a click; not measured.
- The empty-state example is checked by hand only. The spec runs on e2e249, which may already have entries, so it does not assert that button.
- Reduced motion: no motion added.
- Real user data: not touched.

## Shared requests
None.

## Open decision for the owner
Primary green with white text (see report 001). Darkening `--primary` would fix this page too, but it changes the brand colour, so it was left.

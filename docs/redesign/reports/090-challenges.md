# 090 Challenges (/test-yourself/challenges)

## Goal
Give the learner one challenge batch for a skill, let them write an answer, get it checked, keep what they want, and track what is done. Main action: "Give challenges" from a topic. Main next step after a pass: the next batch.

## Today's page (before)
- Achieves the goal, partly. On desktop the whole setup (topic, type, level, time, count, instructions) came first, so "Give challenges" sat well below the fold.
- Every choice was shown at once, though defaults suit most first runs.
- With no skill active, the notice said the draft was not saved only in part. Results still appeared with nothing saved, and the notice did not say so.
- After a passed check there was no next step. The result gave only a count of kept items.
- The Kept count and the result line said different things.

## What changed
- Setup: topic first, then "Give challenges". Type, level, time, count and instructions moved into a "Tune the challenges" disclosure. Its summary line shows the current choice (for example "Solve a problem · Beginner · 30 min · 3 challenges"). The "More options" disclosure was replaced by this.
- No-skill notice: says plainly that the draft and kept challenges will not be saved, with a link to Learn.
- Result progress line: "N challenges · N kept · N passed" (was only "N kept", shown only when above zero).
- Passed check: "New batch at <next level>" button in that card. It runs a new batch one level up, keeps ticked and answered challenges, and sets the form's level so the learner sees it. Hidden at the top level. A failed check does not offer it.
- Errors for that button show in its card, beside the button, not at the bottom of the list.
- New lib/levels.ts (nextLevel) with levels.test.ts (node:test).
- useChallengeGiver.give() takes optional overrides. Calls without arguments behave as before.
- Adopted design comment added at the top of ChallengesPage.tsx.
- Spec updated: test-yourself-challenges.spec.ts opens Tune before checking the choice groups, and the instructions test now uses Tune.

## Kept as before
- Reset with the second-tap confirm, the topic examples, the voice input, copy, the Kept tab, Markdown copy and download, time spent, answer checks, hints, success criteria, coach note, and "New challenges".
- Storage format and namespaces are unchanged. Older drafts load as before.
- Nothing removed. The AI notices are unchanged.

## Verified
- TypeScript: no errors in the challenges folder or the page folder.
- Unit tests (node:test via jiti): levels 2 of 2; normalise, namespace, kept, validate, export all pass.
- Playwright, test-yourself-challenges.spec.ts on the QA server: 6 of 6 pass.
- Screenshots (qa090, seeded fake subject "Python" and a saved draft with 3 challenges, one passed): desktop 1366 and phone 390, light and dark. No sideways scrolling, no console errors.
- Interaction script: Tune opens on phone in dark mode; "View last result" opens the result page on phone; "New batch at Intermediate" on desktop shows the AI-not-configured error beside its button and the form moves to Intermediate.

## Not verified
- A real AI run (QA has dummy model keys), so generated results, a real passed check, and the harder batch's success path are not seen on screen. Seeded results are fake.
- Keyboard walk-through and screen reader on the new disclosure and harder button.
- Contrast was not measured for the new text on the tinted box.
- lib/store.test.ts fails under plain jiti with "Cannot find module '@/features/master-subject/lib/store'" (it imports server-only code). This is the known failure type in the brief. I did not check it against the code before my edits.

## Shared requests
None.

## Open decisions for the owner
- After a failed harder batch, the form keeps the new level (shown in Tune). This is transparent, but the learner may prefer it to revert. Easy to change.
- With no skill active, Give challenges still runs and shows results, which are not saved. Blocking the run would be safer but is a behaviour change, so I kept it and made the notice plain.
- The "Give challenges" button uses the primary green. See the contrast question in 001-foundation.md.

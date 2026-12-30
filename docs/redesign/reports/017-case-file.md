# 017 Case File (/think/deduction)

Status: done, with the gaps listed below.

## Goal
Train deduction. A person reads cluttered scraps, judges how sure the scraps let them be about each claim (Proven, Likely, Not shown), pins only the scraps that prove it, then checks the answer. The main action is judging the claim, and the page should show progress and what to do next.

## Was it achieving the goal?
Partly. Working code, and the AI disclosure was clear. But:
- Starting needed a slow AI call. A new user with no sample saw one dashed sentence and had to wait before anything could be learned.
- The verdict buttons were bare labels. Their meanings sat in a footnote shown only after the claim, so people had to guess.
- Progress across claims was only the text "Claim 2 of 4". Nothing showed which claims were clean or missed.
- After the last claim, the next step was a sentence ("Press New case"), not a button.
- The "Check my deduction" button was disabled with no reason given.

## What changed
- New `lib/sample.ts`: a hand-written case ("The late train", 8 scraps, 4 claims). The empty state has a "Try the sample case" button. It needs no AI and no model keys. It is labelled as hand-written.
- Verdict choice: three cards, each with its meaning in plain words.
- Claim strip: one chip per claim (To come, Current, Clean, Missed), with `aria-current` on the current one.
- Disabled "Check" button now has a hint: "Choose how sure you can be first."
- Finished state: "Start another case" is a real button.
- AI case area: a short line says AI can make mistakes and that only theme and level are sent. Cases are labelled "AI-written" or "Sample".
- Error box: plain message from the server, now in a bordered alert.
- Stored game shape is unchanged. New field `sample` is optional. Server action unchanged. Storage key unchanged.
- Adopted design comment added at the top of `CaseFilePage.tsx`.

## Removed or merged
Nothing removed. The old empty-state example text is now a numbered "how to" list plus the same example sentence.

## Verified
- `node -e "require('jiti')(process.cwd())(...)"` on `sample.test.ts` (3 pass), `grade.test.ts` (4 pass), `grade-edges.test.ts` (10 pass).
- `npx tsc --noEmit -p .` from `webui/`: 0 errors overall.
- Playwright `think-deduction.spec.ts` against 127.0.0.1:8120: 6 passed, 1 skipped (first-run empty-state test skips because the seeded account already has sessions). Updated the example text and added a sample-case test.
- Screenshots (qa017, 1366 and 390 wide, light and dark): empty, sample loaded, checked, finished, AI error. No sideways overflow, no console errors. Looked at the images; the verdict fade after check was fixed.

## Not verified
- AI case generation (QA has dummy keys, so only the error path ran). The success path for AI cases is unchanged code, but I did not run it.
- Screen reader and keyboard-only walkthrough. Focus rings and 44px targets are in the code, not tested with a real input device.
- Contrast was judged by eye, not measured.
- Phone layout with a long AI case (16 scraps) was not screenshotted.

## Shared requests
None.

## Open decisions for the owner
- Should the sample case be replayable from the picker, or only shown when there is no case yet? Right now it is only offered on an empty session.
- The spec still signs in as the seeded account `e2e320`. QA runs with `qa017`; I left the account as it was.

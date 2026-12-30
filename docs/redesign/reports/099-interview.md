# 099 Interview Simulator (/work/interview)

Goal: a person preparing for a real job interview can start a practice round quickly, see how each answer scored and what to fix, and see progress across the round and across rounds.

Is it achieving it: Partly. Setup, answer, review and report all work. The first screen gave no real example of what a round looks like, the setup retyped background the person already keeps in the CV Builder, and the session did not show progress across its questions.

## What was wrong
- Before the first round, the result area said "Your interview appears here" over a numbered sentence. No example.
- Candidate background (experience, skills, name) had to be typed again, though the CV Builder holds it.
- During a round the header showed the question count and average, but not which questions were scored or which was in progress.

## What changed
- Empty state: an example card with a sample question, a sample score (labelled "example score") and a fix line, plus three plain steps. New file `components/session/InterviewExample.tsx`. Says it is not the person's data.
- Session header: a strip with one chip per planned question. Scored chips show the score, the current one reads "now", the rest are dashed. Screen readers get "Question n, scored / in progress / to come". Pure logic in `lib/timeline.ts`.
- Setup: "Use my CV" under "Your experience" fills it from the CV Builder summary and experience (limit 1000 characters, cut at a word). It fills the name only when the name field is empty. Hidden when the CV has no text. Full width on phones. The note says an AI model receives it. Pure logic in `lib/cv-prefill.ts`.
- Route `work/interview/page.tsx` now reads the career document for every visit (it previously read it only with `?application=`), and passes the CV prefill down.
- Adopted-design comment at the top of `InterviewPage.tsx`.
- Unchanged: field names, saved profiles, draft storage, the two-tap end button, the report, all server actions. Nothing removed or merged.
- Spec `test_setup/e2e/specs/work-interview.spec.ts`: the empty-state assertion now checks the new example copy.

## Verified
- `npx tsc --noEmit -p .` from `webui/`: 0 errors overall.
- `node:test` via jiti: `timeline.test.ts` 4 pass, `cv-prefill.test.ts` 4 pass, existing `progress.test.ts` 14 pass.
- Screenshots on the QA server at 1366 and 390, light and dark: setup, example empty state, filled in-progress session, and the page after "Use my CV". No sideways scrolling, no console errors.
- Filled state: faked two scored answers and one current question in the QA data folder. Strip reads "Q1 6.5, Q2 8.0, Q3 now, Q4, Q5" on phone and desktop.
- Error state: Start interview with dummy keys shows "Add a model profile in Settings > AI…", the answers are kept, and "Try again" is offered.
- Playwright `work-interview.spec.ts`: first run 5 of 6 passed; the failure was my old empty-state text, now fixed. After the fix, the empty-state and typing tests pass on rerun. One run hit the known sign-in redirect timeout (not this app). I did not get a single clean full run after the fix.

## Not verified
- Review stage, stronger-answer block and report were not re-screenshotted; I did not change them.
- Real model output (no model in QA), so AI success text is unseen with live data.
- Keyboard walk-through, screen reader, reduced-motion behaviour, and contrast (not measured).
- The new "Use my CV" button is not in the e2e spec (the e2e account has no CV).
- QA-only side effects: qa099 has a CV (`career.board.json`), a faked session with two scores, around ten extra empty sessions, and a regenerated sign-in state file. None of this is in the repo.

## Shared requests
- `ExplainerPageShell` on phones puts the result behind a control, so the new example is not visible on the first phone screen. A shared change to show an empty result on phones, or a one-line preview, would fix it. Not edited here.

## Open decisions for the owner
- The CV has no skills field, so "Use my CV" fills only experience and name. Should the skills come from the CV Builder's job-target skills marked "Can show"?
- Should "Use my CV" also be offered for the job description?

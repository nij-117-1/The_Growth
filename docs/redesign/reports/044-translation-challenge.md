# 044 Translation Challenge (/linguistic/language-tester/challenge)

Status: done, with the unverified items below.

## Goal
Give the learner one real-life line to translate in their own words, get it checked (corrections, a verdict, a tip), then improve it or compare with a model answer and move on. Success means a learner knows what to do next at each point and can try another line quickly.

## Is today's page achieving it?
Partly. The form and the result were clear, but:
- The empty state was only a sentence and three example buttons. It did not show the task.
- After a check, nothing said what to do next (improve, check again, or move on). "New challenge" was only in the header toolbar.
- Once the answer was correct, the page still offered "Check my answer" and nothing for the next step.
- "Check my answer" stayed the same label after a check, so it was unclear the answer could be checked again.

## What changed
- Result: a three-step strip (Translate, Check, Improve) with the current step marked (`aria-current`), and one title and hint line saying what to do now.
- Next action: "Next challenge" replaces "Check my answer" once the verdict is correct. It starts a new set with the same settings.
- After a check, the button reads "Check again". While the answer is unchanged it is disabled, and the hint says to edit first.
- Empty state (desktop): the three-step loop, an example line (labelled as an example in English, not AI output), and the example starts. Phones keep the example starts under the form, as before.
- New pure logic: `lib/challenge-flow.ts` decides the step and next action from the attempt and the verdict. It has `lib/challenge-flow.test.ts` (6 tests, `node:test`, passing).
- Adopted-design comment at the top of `TranslationChallengePage.tsx`.
- Spec: one assertion added for the loop text in the empty state.

Unchanged: form fields, settings, saved draft and result format, AI calls and actions, copy/download/regenerate, the AI and privacy notes, the model answer and cultural tip, the mistake memory.

## Files
- `components/pages/TranslationChallengePage.tsx` (empty state, comment)
- `components/results/TranslationChallengeResult.tsx` (steps, next action, `onNext` prop)
- `lib/challenge-flow.ts` and `.test.ts` (new)
- `test_setup/e2e/specs/linguistic-language-tester-challenge.spec.ts`
- Not edited: `TesterLayout`, `TesterParts`, `useTester`, `types/index.ts`, `mistakes.ts`, the other tester pages.

## What I verified
- Screenshots (qa044, fake saved results in localStorage): empty, typed, checked (close), edited after check, correct with model answer shown; desktop 1366 and phone 390, light and dark for the empty and close states. No sideways overflow. No console errors.
- Real error state: pressing Check with no language pair shows the alert under the answer and keeps the text.
- Type check: no errors in `language-tester`.
- Unit test for `challenge-flow`: 6 of 6 pass.
- Playwright spec for this route: 6 of 6 pass against the QA server (account e2e207, as in the spec).

## What I did not verify
- No model in QA, so the real check, generate and "Next challenge" calls were not run end to end. The success states were shown from injected data only.
- Keyboard walk-through and screen reader.
- Contrast was not measured (the owner's open decision in 001 applies here too).
- Phone sticky bar in a real scroll (screenshots are full-page, where the sticky bar overlaps the text box; this is the existing design).

## Shared requests
- A progress count across a set of challenges (e.g. "3 checked, 2 correct") would need an optional field in `ChallengeResultSchema` in `features/linguistic/language-tester/types/index.ts`. That file is shared by the three testers, so I did not change it.

## Open decision for the owner
- The empty-state example line is in English. Should it be shown in the learner's own language, or kept as a plain English example?

# 123 Nutrition (Vitamin & Nutrition Checker): /personal/nutrition

Status: done, with one caveat (a real AI result could not be produced in QA, so the success state was checked with fake stored results).

## Goal
Help a person see, in under a minute, what a meal or packaged food gives them and what it lacks for their goal. Their real question is "is what I'm eating doing anything for me, and what should I add next?"

## Is the page achieving it?
Partly. The content is sound, and the score is at the top. But the answer is buried in a long page: score, summary, allergens, cautions, foods, a nutrient table of up to 15 rows, then the gaps at the bottom. Each check replaces the last one, so nothing builds up over a day or a week. The empty state gives its example only as text, so nobody can try it with one tap.

## What was wrong
- The answer (what is missing, what to limit) sat at the bottom of a long result.
- No memory of earlier checks; a new check overwrote the last one.
- The example was text only; the form had no way to try one.
- The result note said "saved as a draft" with no sense of where or for how long.

## What changed (inventor shortlist; chosen: 1 and 2 and 3)
1. At a glance (sharp change). The result opens with the health score, the top three gaps for the goal, and nutrients flagged high. It is built from the result already returned, so there is no extra model call. The full summary and table stay below.
2. Recent checks (new way of working). The last 8 checks are kept in this browser. Tap one to read it again; "Clear history" needs a second tap ("Confirm clear"). On phones the list sits under the form; on desktop it sits above the result, because the form column scrolls and a list under it would be out of sight.
3. Example chips. "Oats, banana and milk" and "Chicken and rice" fill the food box when it is empty. They disappear once the box has text, so typed input is never overwritten.
- Regenerate is hidden while an older check is on screen, so it can never re-run the form instead of the check shown.
- The form note now says text, last result and recent checks stay in this browser.
- Moonshot, not built: photo-first "snap your plate" flow. Untried.
- Adopted design comment added at the top of NutritionPage.tsx (differs: answer-first, per-browser history, example chips).

Files: NutritionPage.tsx and NutritionResult.tsx (changed); components/history/NutritionHistory.tsx, lib/glance.ts, lib/glance.test.ts, lib/history.ts, lib/history.test.ts (new); test_setup/e2e/specs/personal-nutrition.spec.ts (updated, plus 2 new tests). Nothing else touched. The old storage key (tools.nutrition.v1.result) is unchanged; the new key is tools.nutrition.v1.history. Older saved results still load.

## Verified
- Type check: `npx tsc --noEmit -p .` in webui reports 0 errors across the whole project.
- Unit tests (node:test via jiti): glance 4 of 4, history 7 of 7, to-markdown 6 of 6 pass.
- Screenshots (qa123, fake stored data), desktop 1366 and phone 390, light and dark: no sideways scrolling, no console errors on the page itself. Read the images: at-a-glance, history list, empty state with chips, and the dark result all look right.
- Interaction walk (desktop, and phone for reopen): chip fills an empty box; a failed check shows the alert and keeps typed text; reopening a fake check shows its result; Clear history asks first, Cancel keeps the list, Confirm clears it.
- Playwright spec (personal-nutrition.spec.ts, 8 tests: 6 existing, 2 new, against 127.0.0.1:8120): 8 of 8 in the final full run.

## Not verified
- A real model result (QA keys are dummies). The success state uses fake stored data only.
- Keyboard walk-through and screen reader reading of the history list and chips.
- Touch target sizes measured on a device (the Button built-in 44px is relied on for chips).
- Contrast of the new muted text and the "Flagged as high" list in dark mode (looked fine by eye, not measured).
- The lint run (not requested).

## Test-run notes
- Earlier spec failures were races in the spec, not page bugs: clicks before hydration, a reload before the 300 ms draft write, and assertions that ran before restored values appeared. Fixed in the spec.
- The shared sign-in helper (e2e/support/session.ts) clicks before /login hydrates, which can put the password in the URL. The spec now uses its own hydration-aware sign-in and a 60 s limit, because the shared QA server is slow under load. The shared helper is unchanged.
- The spec signs in as its own existing account (e2e264), as written. Screenshots and manual clicks used qa123. Its sessions expired a few times during the run; I rebuilt the saved state.
- prompts.test.ts (existing, not edited) fails under plain jiti with "Cannot find module '@/features/ai/lib/structured'". The `@/` alias does not resolve there. Not caused by this change; left alone.

## Shared requests
- FormActions (features/learning/explainer/components): on desktop at 1366 x 768 the sticky "Check Nutrients" dock covers the bottom of the form, including the "Quantity or serving" field when the section is open. A shorter dock or moving the note would help every form. Not changed here, because it is shared.
- e2e/support/session.ts (signIn): click only after the login page hydrates (wait for network idle), and allow more than 20 s for sign-in. Used by many specs. Not changed here.

## Open decisions for the owner
- Storage is per browser (localStorage), not per account. The history list is lost on a new device. Moving it to the server would be a separate change with data scoping.
- Should a check be added to the Food Diary (another app) with one tap? Not built: it crosses apps.
- Should a reopened check also restore its inputs to the form? Not done, because restoring would overwrite what the person is typing. Regenerate is hidden for reopened checks instead.

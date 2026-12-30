# 110 Money first step (/personal/money-first-step)

Goal: a person who does not know where to start with money answers a few yes or no questions and leaves with one small first step and a place in the app to act on it. Nothing is saved and no model is called.

Is it achieving it: Partly. It worked, but all eight questions and their checkboxes showed at once, the result was one line of text with no next action, and the only button led to a path that was not the step itself.

## What was wrong
- Eight ticked boxes before any answer: a long form for a question that stops at the first "no".
- The result was a sentence. Nothing led from it to the place where the step is done.
- "Show my first step" was a second press after ticking, and un-ticking an answer hid the result.
- No example of what the result looks like before starting.

## What changed
- One question at a time, with Yes, No and Not sure buttons (44px on touch via the shared Button). Stops at the first no or not sure, so most people answer two or three questions.
- Progress line and bar: "Question 2 of 8", or "Stopped at question 2 of 8".
- The first question's intro gives a real example: a no gives Know where your money goes.
- Result card: the step, one sentence on why, the question that decided it, a link to the page to act on it ("Open My budget", "Open Calculators", "Open Practice month"), "Change last answer" and "Start again".
- Focus moves to each new question or result, so a screen reader announces it.
- "Make it a goal" (Add a money path) kept as it was, below the check.
- `features/money/lib/check.ts`: each ladder gets `why` and `place`; new pure `walkCheck` for the one-at-a-time walk. `startLadder` unchanged.
- The page file and `MoneyShell` are unchanged.

Removed or merged (say so): the all-eight checkbox list and the "Show my first step" button are gone. Un-ticking an earlier answer is now "Change last answer" or "Back to the last question".

## Verified
- `check.test.ts` (12 new and existing cases across it) and `money.test.ts` pass with `node -e "require('jiti')(process.cwd())(...)"`.
- `npx tsc --noEmit -p .` shows no errors in the money folders.
- QA at 1366 and 390, light and dark: idle, stopped result, all-yes result. No sideways overflow, no console errors. Focus moves to the result heading.
- Scripted flow on qa110: Yes then No gives the budget step with the right link; Change last answer; eight yes gives investing; Add a money path works; Start again works.
- Playwright `personal-money-first-step.spec.ts` (updated to the new screen, run from `The_Growth/test_setup`): 8 of 8 passed. The spec signs in as e2e257, as before.

## Not verified
- Screen reader and full keyboard walk-through beyond focus placement.
- Contrast of white text on the primary green (same open decision as 001).
- Whether people want a full list of all eight questions at once; the new flow hides it.

## Shared requests
- `MoneyShell` (also used by budget and calculators): on phones the five tabs wrap to two rows. Its tab list is also copied in `PracticeTabs.tsx`. One shared constant would stop the two drifting.

## Open decisions for the owner
- "Not sure" counts as no, so an unsure person starts one step earlier. This matches the old logic; say if you want a third outcome.
- The place each step links to is my choice: saving → My budget, debt and investing → Calculators, tax → Practice month. Change in `check.ts` if you prefer others.
- Results are not saved, so a reload starts again. This keeps the "nothing is saved" promise.

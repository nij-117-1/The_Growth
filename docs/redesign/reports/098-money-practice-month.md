# 098 Money Practice Month (/money/practice)

Status: done. QA account qa098. Model calls: none (the game is pure logic).

## Goal
A person practises one invented month of money choices with no real cost. They should see how small choices (food, scams, a surprise bill, a night out) move the balance, how card interest adds up, and leave with one thing to try. Users: people who want to rehearse money decisions before using real money.

## Is it achieving it (before)
Partly. The choices, balances and end result were clear on desktop and phone. But the effect of each choice was hidden until the month ended, there was no way to go back one step, the price of each choice was only in some labels, the end screen gave one sentence and no next action, and finishing the month failed silently.

## What changed
- Month statement: one line per choice (step, choice, money moved, money left to spend), built from the same pure logic. Empty state gives a real example.
- Price on every choice: "100 to savings", "150 off the card", "−160", "No cost". Amounts were removed from the button labels so the price is shown once, in the same place.
- Undo last choice: goes back one step, on desktop and phone (placed at the foot of the card).
- Focus moves to the new step heading after each choice (keyboard users lost their place before).
- Finished month: names the biggest spend, links to "Build this into My budget" (/personal/budget), and shows the save result: a loading step, "Saved to today's activity log.", or an alert with the choices kept and a "Try again" button.
- finishPracticeAction now returns a result (ok or error) instead of void, and catches recording failures.
- Balances sit in a strip above the decision on every width; the statement is a side column on desktop and stacks below on phones.
- Choice buttons are at least 44px tall.
- Page no longer uses MoneyShell (see Shared requests); it uses PageHeader, FeaturePage and its own tab list.

Labels that changed (the spec was updated): "Put 100 into savings now" is now "Put it into savings now"; "Pay 150 off the card" is "Pay the card down now"; amounts were removed from "Plan meals and shop once", "Takeaways most nights", "Repair it", "Invite them round instead", "Go with no limit"; "Send 200" is "Send it"; "New phone: 600" is "Buy a new phone". Choice indexes, the money maths, notes and the stored activity key are unchanged.

## What I verified
- Screenshots at 1366 and 390 wide, light and dark, before and after, at start, mid-game and finished. No sideways overflow, no console errors.
- Scripted run (clicks, undo, finish): balances match hand calculation (275 / 100 / 255 after undo and repeat); focus moves to the new heading.
- Forced save failure (server action POST answered 500): alert shown, choices kept, "Try again" saves.
- Unit tests, node:test, from webui/: practice.test.ts 10 pass; statement.test.ts (new, 8 tests) 8 pass.
- Type check: `npx tsc --noEmit -p .` from webui/ exits 0, no errors anywhere.
- Playwright spec: `test_setup/e2e/specs/money-practice.spec.ts`, 7 of 7 pass against 127.0.0.1:8120 (updated to new labels; added undo, statement, save status and focus checks).

## What I did not verify
- actions.test.ts did not run: plain jiti fails with "Cannot find module 'server-only'" (known before this run). With the `@/` alias it fails the same way. Type check covers the change, but the test is unrun.
- Keyboard-only focus ring and screen-reader output were checked by reading the code and the Button/states components, not with a screen reader.
- Contrast of the tinted note box in dark mode was checked by eye only.
- Lint not run (not asked).

## Shared requests
- MoneyShell (features/money/components/MoneyShell.tsx) is shared by the money-first-step, budget and calculators pages. Its tab list is copied into PracticeTabs.tsx. A shared change could export one TABS list, or let a page pass its own tabs. I did not edit MoneyShell.
- Shared PageHeader/FeaturePage worked as-is. No other shared request.

## Open decisions for the owner
- Past months: the page keeps no history between visits. Saving each finished month (a small new store, scoped to the user) would let people see progress over time. Not built, since it adds stored data.
- The "Build this into My budget" link is new. Say if it should go, or lead somewhere else.
- The choice wording changed (see above). Say if the old wording should come back.

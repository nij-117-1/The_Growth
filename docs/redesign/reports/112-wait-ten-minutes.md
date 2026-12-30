# 112 Wait ten minutes (/personal/feel/wait)

Goal: someone with an angry reply or a strong urge parks it for ten minutes, then decides what to do without acting in the heat. Usually on a phone, in the moment, often in a hurry.

## Was the page achieving it?
Partly. A timer and three choices existed, but:
- The parked words sat in an editable box, so it was unclear they were being held.
- A reload (or a phone that reloads the tab after locking) lost the wait, though the page said "keep this page open".
- After a choice the page was a dead end until a reload.
- The empty state had no real example, and nothing recorded how the wait went.

## What changed
- Header uses PageHeader, like the other pages.
- Desktop: two columns, the words on the left and the clock and choices on the right. Phone: stacked, words first.
- While waiting, the parked words show read-only with a cooling bar and an m:ss clock. "Stop waiting and edit" returns the words to the box.
- The wait is kept in sessionStorage with its end time (this tab only), so it survives a reload.
- Optional 1 to 5 strength before parking and after the ten minutes. A final choice (Do it calmly or Let it go) with both strengths saves a calm moment (better, same or worse) through the existing saveMomentAction. Otherwise it records the existing drill as before.
- "Change it" returns the words to the box for another wait. "Start a new wait" appears after a choice.
- Example text in the box, and a line saying the words stay in this tab only, are not saved to the account and are not sent to a model.
- New: lib/wait.ts (pure rules), lib/wait-store.ts (tab storage), lib/wait.test.ts (6 node:test cases).
- Spec: one test added (reload keeps the wait; stop returns the words). The five existing tests are unchanged.

## Verified
- `npx tsc --noEmit -p .` in webui: no output, so no errors.
- `wait.test.ts`: 6 of 6 pass.
- Screenshots as qa112 at 1366 and 390, light and dark: empty, waiting and done states. No sideways overflow, no console errors.
- Scripted flow (fake clock for the timings, real time for the reload): 20 of 20 checks pass, including change it, start over and strength after.
- Playwright `personal-feel-wait.spec.ts`: 6 of 6 pass on the final run. Two earlier runs failed at sign-in (the QA server was slow under other agents' load); one passed on rerun.

## Not verified
- A real ten minutes (the fake clock was used).
- Keyboard walk-through and screen reader.
- Contrast of the selected chip and the parked quote (not measured).
- On the dev server, a reloaded page shows the empty form for a few seconds until the JavaScript loads, then the stored wait appears. Park cannot be clicked before that, so a live wait cannot be overwritten. Production timing not measured.

## Inventor notes
- Built: keep the words visible while cooling; survive reloads; measure the urge before and after; a loop back to a new wait.
- Not built: a vibration or notification at time up (needs permission and is patchy on iOS); a "reach one person" step after the wait (would reuse another app's action).

## Shared requests
- Optional: the shared Chip, when disabled and checked, fades to a pale colour that is hard to read. Not changed here.

## Open decisions for the owner
- Should the calm moment be saved only for a final choice with both strengths (as built), or for every choice?
- Is a strength rating (1 to 5) acceptable on this page? It is optional and stays in the record.

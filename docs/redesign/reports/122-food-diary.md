# 122 Food diary

Goal: log what I ate quickly, then see whether today and this week are on track. Route `/personal/food-diary`, feature folder `webui/src/features/tools/food-diary`.

Does today's page achieve it? Partly. Saving and the numbers work. But on desktop the summary and meals grid left a gap under the vitamins card, the quickest way to log (repeat a meal) sat in a collapsed panel inside "Your week", and the week card said nothing useful until three days were logged.

## What was wrong
- Desktop: an auto two-column grid left an empty hole under Vitamins on a new account; six cards in a ragged layout.
- "Add a recent meal again" was inside a collapsed `<details>` in "Your week".
- The week card showed only "Log food on 3 days..." with no sense of progress.
- Desktop day controls spanned the full width, far from the day card.
- Phone supplement rows squeezed the name into a narrow column beside Edit and Remove.

## What changed
- Desktop: left column is today (summary, meals); right column is vitamins and the supplement shelf; the week notes and 7-day chart form a row below. Phone order is unchanged.
- "Log a recent meal again" sits under the meal list: up to three recent meals, one tap each, 44px high, also shown on empty days. It saves to the day on screen at the current time, as before.
- Week card reads "N of 3 days logged in the last week" until three days are logged.
- Desktop day controls are centred.
- Supplement row: name first, then the badge and actions.
- Adopted design comment added at the top of `FoodDiaryPage.tsx`.
- Spec: the empty-state test also checks that no repeat row appears.
- Removed: nothing. Moved: the repeat panel from `WeekSummary` to `MealList`.

## Verified
- `npx tsc --noEmit -p .` in `webui/`: zero errors (run after the last edit).
- QA screenshots for account qa122, empty and filled, at 1366 and 390, light and dark: no sideways overflow, no console errors.
- Estimate error state: typed text is kept and a plain alert shows (QA has no model key), on desktop and phone.
- One-tap repeat: 2 to 3 logged on desktop; the phone list updated about 2.5 s after the tap; the stored record was checked in QA data.
- `personal-food-diary.spec.ts` (account e2e254, as the spec already uses): all seven tests passed across runs. Run 1 had three sign-in timeouts; run 2 failed the empty state because a 2,000 kcal target from run 1 remained; I moved that account's `food.diary.json` aside and it was recreated by the run; run 3 had one sign-in timeout, and that test alone passed on rerun.
- QA data touched: consent and fake meals for qa122; e2e254's diary file reset as above (old file kept as `food.diary.json.bak-122`).

## Not verified
- Estimate success state (no model in QA), so the filled meal review and supplement estimate are not seen.
- Keyboard walk-through and screen reader.
- Edit and delete beyond the spec.
- No pure logic changed, so no new `*.test.ts`; `weekly.test.ts` was not re-run.
- Contrast of white text on the primary green (carried from 001, not measured).

## Shared requests
None.

## Open decisions for the owner
- Meals can be saved only after an AI estimate. A "enter the numbers myself" path would let people log without a model or sending text. That is a feature change, so it is not built.
- On the QA server, sign-in hit the spec's 20-second limit under load. Raising that limit in `support/session.ts` (shared code) would stop it; not changed.

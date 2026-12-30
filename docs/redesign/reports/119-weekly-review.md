# 119 Weekly Review (/personal/review)

Status: done (with the QA caveats below).

## Goal
Help the person look back at the week and pick one change for the next. Shared with all skills, private, and never sent to a model. Who: anyone who keeps a weekly habit. They should be able to finish a review in a few minutes and see whether last week's change happened.

## Is it achieving it: Partly
The form is clear and saves, and the recap of the week is useful. But the page starts from a blank form, nothing asks about last week's chosen change, and after saving nothing says whether the text is saved. Earlier weeks shows only "Your earlier reviews will appear here", with no example.

## What was wrong
- A blank page with no starting point, even when the week had real activity (a finished goal, sessions).
- The change picked last week was never followed up, so the review did not feel like it led anywhere.
- No save state: after editing or saving, the person could not tell what was stored.
- Deleting or saving an earlier week did not refresh the list on this page (the action revalidated other pages only).
- Tabs and the page header showed ISO dates (2026-12-28), not readable dates.
- A damaged reviews file fell back to the shared error page, with no route-level message.

## What changed
1. Last week's change check: when last week's review has a change, this week opens with "Did you do last week's change?" and Done / Partly / Not yet. It is saved with this week's review as an optional field (`lastChangeDone`). Older entries read as unanswered.
2. Start from your week: one-tap sentences built from the week's real facts (My Path sessions, Mind Gym days, milestones, goals, at most three per section). A tap adds the sentence to "What went well?" and the chip is disabled once added. No AI.
3. Save state beside the button: "Unsaved changes.", "Saved.", or "Not saved yet." The form keeps its own baseline, so the state stays correct without a page reload.
4. Earlier weeks: "Reviewed N of the last 8 weeks", a labelled example when the list is empty ("Example, not your data"), and last week's change result shown in each saved review.
5. Readable dates in the tabs ("This week 28 Dec") and the header ("Week of 28 Dec 2026"). Delete confirmation also names the readable date.
6. Route error state (`error.tsx`) for a damaged reviews file: says nothing was changed, with Try again.
7. Save and delete now refresh the page (`router.refresh()` and revalidating this route).

Nothing was removed. Save/Update, the week tabs, the recap, Earlier weeks and the two-tap delete all remain. Stored data stays backward compatible: the new field is optional, and `changeNext` (read by My Growth) is unchanged.

## What I verified
- `npx tsc --noEmit -p .` in webui: 0 errors (whole project, after the last code change).
- node:test, run from webui: review-page.test.ts 10/10, highlights.test.ts 5/5 (new), growth.test.ts 6/6, links.test.ts 4/4.
- QA screenshots for qa119 at 1366 and 390, light and dark: filled states, the check card, the chips, saved and unsaved states, the example empty state, and the error state. Sideways overflow 0px in every shot.
- Playwright spec `personal-review.spec.ts`: 7/7 passing in the final full run against the QA server. Covers tabs, save and reload, recap, delete, the new check and save state, and the no-AI-control rule.

## What I did not verify
- Real data. Only fake QA data (one goal, one review pair) was used. Mind Gym, path and milestone chips were not exercised with live data.
- Screen reader and keyboard-only flow were not tested by hand. Focus rings and labels were checked by reading the code and the spec.
- Contrast was not measured; the colours come from theme tokens.
- `actions.test.ts` cannot run with the plain jiti command (`server-only` not found). This is the known issue from the brief. The saved-review changes it covers were checked by tsc and the spec only.
- The QA server was under heavy load (load average 14 to 19). Sign-in took about 20 seconds, so the spec now uses its own sign-in helper with a longer wait and a 180-second test timeout. The shared `signIn` helper was not edited.
- One React warning ("state update on a component that hasn't mounted") appeared once in the first screenshot before my changes. It did not come back in later runs. I did not trace it.

## Shared requests
None.

## Open decisions for the owner
- Should last week's change also appear on My Growth (another app)? Not changed here.
- Should the example in Earlier weeks stay in every empty state, or only until the first save?
- I did not add an AI summary of the week. It would conflict with the page's "not sent to any AI model" promise. Say if you want it, with a clear label and consent.

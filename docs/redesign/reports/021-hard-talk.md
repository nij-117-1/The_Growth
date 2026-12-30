# 021 Hard conversation (/communicate/hard-talk)

Goal: help someone plan a difficult talk (calm down, see their side, find their words, agree a next step), rehearse it with the AI, then come back and say how it went. Status: partly achieved before this run.

## What was wrong
- Phones: the saved plans and the "Did you have the talk?" follow-up sat below the whole five-box form.
- Empty form with no example, and a one-line empty list.
- Saving gave "Plan saved." and cleared the form, with no next step.
- No sign of progress over time.
- Errors sat at the bottom of the page, out of view on phones.
- The title block was hand-written, not the shared PageHeader.

## What changed
- Plans waiting for an answer sort first. On phones, the list moves above the form when something is due.
- Count line under "Your plans": "N open · N had the talk".
- After a save: "Rehearse it" and "Not now" panel.
- Empty state with a real example and "Fill the form with an example". The example is not saved until Save is pressed.
- Loading names the step ("Saving your plan…", "Deleting…"). Errors use the shared ErrorState inside a feedback area that scrolls into view.
- Editing scrolls to the form and respects reduced motion.
- Due banner and saved panel use a primary tint, not the `bg-accent` token (see shared requests).
- PageHeader and shared states on the page and on its loading.tsx.
- New `features/people/lib/hard-talk-view.ts` (pure: order, counts, example) with `hard-talk-view.test.ts`.
- Kept: every field and label, the data format, all actions, the AI note, the safety note, Rehearse, Print, Edit, Not yet, Delete with two taps, and notes.
- Removed: nothing.
- Adopted-design comment added at the top of HardTalk.tsx.

## Verified
- `npx tsc --noEmit -p .` from webui: no output (no errors).
- `hard-talk-view.test.ts` with node:test: 5 of 5 pass.
- Playwright `communicate-hard-talk.spec.ts` on the QA server: 6 of 6 pass. One assertion changed: "No plans yet." is now "No plans yet" (the new empty state title).
- Screenshots at 1366 and 390, light and dark, empty and filled (three plans, one due, one talked). No sideways overflow, no console errors.
- QA data: I edited `/tmp/opencode/qa/data/user-data/qa021/people.plans.json` to make one plan due and one talked. The pre-edit copy is at `/tmp/opencode/qa/work/qa021/plans.bak.json`.

## Not verified
- Clicking "I had the talk", "Not yet", saving a note, and the Rehearse page. The spec only checks the Rehearse href.
- The save error state. QA cannot trigger a server error without changing data, so this is from code reading.
- Keyboard walk-through, screen reader, and the focus ring by eye.
- The rehearsal itself (AI calls fail on QA).

## Shared requests
- Phone navbar cuts the page title to "Communicate · Hard conve…". This is in shared layout, not this app.
- `bg-accent` renders as a bright cyan in the current theme. Other callouts may use it too. I avoided it here.
- Open from 001 still stands: white text on primary green may be under 4.5:1. The disabled "Save plan" button looks light on both themes.

## Open decision for the owner
- Should the example fill be offered only when the list is empty (as now), or also on the form's first visit?

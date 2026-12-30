# 105 Stressed now (/personal/feel/stress)

Status: done, with one spec test not passing (sign-in flake, see below).

## Goal
Someone who is stressed right now wants to feel a little calmer in a minute or two and leave with one small step. Nothing they type is saved (the page promises this, and it stays).

## Was it achieving it?
Partly. Breathing was first, which is right, but it was plain text with a bare timer and no visual guide. Getting to a step took add, then two taps to sort each worry (radio chips), then a pick, so several steps before the payoff. The empty state was a bare input. Nothing showed where the person was in the process.

## What was wrong
- Breathing had no visible rhythm; the only cue was a text word changing.
- Sorting used small radio chips with no state explanation; you could not tell what was still unsorted.
- Empty state had a placeholder only, no real example to tap.
- The pick step appeared only after sorting, with no sense of progress.
- The first-step sentence had a double full stop when the worry already ended in one.

## What changed (StressNow.tsx, new StressBreath.tsx)
- Desktop (1024 and up): breathing card on the left, sticky; worries and pick on the right. Phone: stacked, breathing first.
- Breathing guide: a circle that grows on the 4-second in-breath and eases down on the 6-second out-breath, with "Breathe in / out" text. Reduced motion removes the transition, leaving the words and the timer. The 2-minute timer and Stop are unchanged.
- Three-step progress line (Breathe, Sort, Pick one), marked "Done:" for screen readers once reached.
- Sorting: two large toggle buttons per worry (aria-pressed) instead of radio chips; tap again to undo. A line shows "N to sort" or "All sorted".
- Empty state: two example worries that fill the field when tapped (not added automatically).
- Pick: worries shown as toggle buttons; the first-step sentence reads cleanly; "Choose a different one" clears the pick.
- Danger words still show the shared SafetyNote alert.
- The "Adopted design" comment is at the top of StressNow.tsx.
- Unchanged: subtitle, no saving, the drill log on first pick, the help link, the "← Feel" link, and the "This is practice, not therapy" line.

## Verified
- Type check (`npx tsc --noEmit -p .` in webui): no errors anywhere at the end of the run.
- Screenshots: 1366 and 390, light and dark, empty and filled states (fake QA worries, one with danger words). No sideways scrolling; no console errors.
- Playwright `personal-feel-stress.spec.ts` (updated: exact "Add" match, the punctuation change, two new tests for examples/choose-again and progress): 7 of 8 passed on the last run. The one failure is "a worry with danger words shows the help alert", which failed at sign-in (`support/session.ts:10`), before reaching the page. Sign-in also failed in two earlier runs on other tests; the same flake was noted in 001.

## Not verified
- Real screen reader or keyboard walk-through (controls are native buttons and inputs with focus rings, but not tested with a reader).
- Actual reduced-motion setting (the CSS class is in place; not toggled in a browser).
- Contrast of the green selected state and the primary button (not measured; see the owner decision in 001).
- No new pure logic was added. The punctuation strip is inline and covered by the spec; the breathing rhythm is the existing `lib/breath.ts` with its existing tests.

## Shared requests
- `SafetyNote` (gym/feel/components, shared by several apps): in dark mode the alert uses `bg-accent`, which renders as a bright blue box with white text. Its contrast was not measured; please check it in a shared pass.
- The page's two-minute timer is in `StressBreath.tsx` (new), so the older `TwoMinutes.tsx` is no longer used by this page. It is still used elsewhere; no change requested.

## Open decision for the owner
- Keep "Nothing you type here is saved", or save the worries and sorts for the day so the person can see what they set aside? Saving would improve the "proof of progress" side but changes a privacy promise, so it was left as is.
- The first small step is generic ("Ten minutes is enough to begin"). Should it use the worry's own words with an AI suggestion? That would need the AI labelling and disclosure rules in the brief; not done.

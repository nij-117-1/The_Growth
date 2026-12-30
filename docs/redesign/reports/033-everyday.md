# 033 Everyday Phrases (/linguistic/everyday)

Goal: a learner picks a real place (café, bus, pharmacy), learns what to say, what they will hear back, and what the signs mean, then checks themselves. Judged on: "Is the next step obvious?" Partly, before. Yes, now.

## What was wrong
- Desktop without a pair: a dead dashed box on the right; nothing said where to start.
- No sense of progress beyond a "Practised" tag on each row. No next stop after finishing a check.
- Each reply gave only a meaning. Nothing said what to say back, so the page taught words, not a conversation.
- The place page was four long lists before the self-check; the check was far down.
- Heading says "Everyday Life"; the sidebar says "Everyday Phrases".
- Every load with no pair logged a server error, which showed as "1 Issue" in dev.

## What changed
- Progress line above the places: "N of 12 places practised" with a bar.
- Desktop empty state keeps the example and adds "Start with <first unpractised place>".
- After a check: "Next stop" with a button to the next place in teaching order (wraps round).
- Replies show a "You can say" line with listen. The schema gets an optional `answer` on replies; old saved sets still load and simply have no answer until "Make a fresh set".
- Words and Signs are collapsed with counts (progressive disclosure). Nothing removed.
- "Snap something here" moved below the places, so the list is the first action.
- A chosen place with no pair now says "Choose a language pair above to prepare <place>" instead of a blank panel.
- The first-visit no-pair case no longer logs as an error.
- Adopted-design comment at the top of EverydayPage.tsx.
- New pure logic: `lib/progress.ts` (`practisedCount`, `nextPlace`) with `progress.test.ts`; `situation.test.ts` gains two tests for `answer`.
- Spec: one new test for the progress line and the start button.

## Verified
- Type check: `npx tsc --noEmit -p .` from webui, exit 0 (whole project).
- `node:test`: progress 6/6, situation 8/8, quiz 7/7.
- Playwright `linguistic-everyday.spec.ts` on the QA server: 6 of 6 pass.
- Screenshots, qa033, empty and filled (fake pair and a saved Café set), 1366 and 390, light and dark: no sideways overflow, no console errors.
- Full check run on the cafe set (real clicks through the app): finish state, Next stop, and the progress line updating to "1 of 12" with Café marked Practised after reload.
- On the phone, every button and link in the place view is 44px or taller (measured), except the off-screen skip link.

## Not verified
- Real model output: QA has no model, so the `answer` field was only tested with fake data. The prompt change is untested against a live model; check that answers come back and that they are sensible.
- Screen reader and a full keyboard walk-through (focus ring is in place, not walked).
- Contrast measured: not measured. Inherits the open primary-colour decision from 001.
- Old cached sets show no "You can say" until a fresh set is made.

## Not built (idea only)
- A spoken check: say the phrase aloud and get a score. Needs speech recognition and a scoring step, too large for this run.

## Shared requests
- `webui/src/features/navigation/lib/app-categories.ts` line 51 calls this app "Everyday Phrases"; the page heading says "Everyday Life". Please pick one name; I did not change either, so the existing spec still matches.

## Open decision for the owner
- Rename the sidebar item or the heading so they match.

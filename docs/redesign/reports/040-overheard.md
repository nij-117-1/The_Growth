# 040 Overheard /linguistic/overheard

Goal: a learner hears a short scene in their target language (a platform announcement, shop talk), decides what to do, then sees the words, the key phrase, and can save it. Who: a learner with a language pair set. Success: they practise listening and go again.

Is it achieving it: Partly. The listen-then-answer idea works. But with no pair set, the page was a dead end: a disabled button, a dropdown, and one vague sentence. A phone learner never saw an example, because the only one was in the result column, which is hidden until there is a result. After an answer, there was no obvious next step and no sense of progress.

## What was wrong
- The place was a dropdown: two taps to pick, and the options are hidden.
- The empty state was one vague line. Phones never showed it (it lived in the result column).
- After answering, the verdict was a small line under the options. The "Hear another" button was only in the form, far from the result on phones.
- Nothing showed how the learner was doing in this visit.
- Result cards had a 56px blank band above the first line (padding doubled).

## What changed
- Place: a chip group (native radio buttons, 44px on phones) replaces the dropdown. Same 13 options, "Any place" first.
- Empty state: a real example (an announcement about platform 6 and its question), labelled as hand-written, not AI. Shown in the result column on desktop and under the form on phones.
- Result: a "Scene: <place>" line and a "This visit: N of M questions right" tally. Then Listen first, the answer, the verdict, "What was said", the key phrase with Save word, and a "Hear another" button at the end.
- The key phrase box says "The phrase that gave the answer" when right and "The phrase you needed" when wrong.
- Card padding fixed.
- New files: `components/PlaceChips.tsx`, `lib/tally.ts` and `lib/tally.test.ts` (pure, `node:test`).
- The form's dropdown is gone; the other features are unchanged: Play, Play slowly, answer checking, mistake and practice recording, Save word, and the no-pair notice.
- The spec `test_setup/e2e/specs/linguistic-overheard.spec.ts` was updated for the chips and the example.

## Verified
- Screenshots at 1366 and 390, light and dark, empty and filled (fake stored result, qa040 with a Japanese A2 pair). No sideways overflow, no console errors.
- Real error state on QA (dummy key): the plain message sits above the button and the place choice is kept. Loading state checked on desktop: the notice names the step, "Stop waiting" shows, chips are disabled.
- Playwright `linguistic-overheard.spec.ts`: 4 of 4 pass against port 8120.
- `node:test`: tally (4), choice (6), schema (4) pass.
- `tsc --noEmit`: no errors in the overheard folder. One error elsewhere (another agent's work in progress).

## Not verified
- Screen reader and a full keyboard walk-through (the chips use native radios, so arrow keys should work, but I did not test it).
- A real model reply. The filled result was fake data.
- The visit tally after a reload (it resets on reload by design; see open decision).
- Reduced-motion: the page has no new animation.

## Shared requests
None.

## Open decision for the owner
- The visit tally is in memory and resets on reload. Storing it per user would need a new data file, so I did not add one. Answers are still recorded in the practice log.
- Adopted design differs from the house rules on purpose (noted at the top of `OverheardPage.tsx`): place chips instead of a dropdown, an example in the empty state, and a visit tally above the result.
- `PROGRESS.md` is not edited by me. The status mark for 040 is still [~] for you to change.

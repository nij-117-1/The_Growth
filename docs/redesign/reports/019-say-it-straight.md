# 019 Say It Straight (/communicate/clarity-trainer)

Status: done for the scope below. Partly verified: the real AI flow was not run (QA model keys are dummy).

## Goal
Help a person rehearse a work message, make the point first, and cut the words that do not help. They should see what to cut, try again, and see that they are improving.

## Is it achieving it
Partly. The loop exists: situation, answer, coach feedback, retry, model answer on request, progress. What was weak:
- Filler words were only named after a model call. A person typing a draft had no sign of what to cut until they paid for a check.
- The feedback named "Cut this" items but did not show where those words sit in the person's own answer.
- The setup form comes first and is long for a first try. (Left as is, see below.)

## What was wrong (seen on QA, 1366 and 390 wide, light and dark)
- Empty state is good: static example with a weaker and a tighter answer.
- With a scored attempt, the writing box sits in the middle column and the feedback in a third column. The setup form stays in the left column, which is narrow at 1366.
- No overflow at either width; no console errors.

## What changed
1. New `lib/cuts.ts` (pure): a fixed list of filler words and phrases (um, uh, er, erm, basically, actually, literally, you know, kind of, sort of). `findFillers` counts them. `markFillers` splits text into runs so the marked text is exactly what the person wrote.
2. Writing box: a line under the box lists the filler words in the current draft with counts ("Filler words to cut: basically ×1, um ×1"). It is computed on the device as the person types. It says it is "Checked on this device, not by AI", and it makes no model call.
3. Feedback: a new disclosure "Your answer, filler words marked" shows the latest attempt with fillers highlighted (theme warning tint). Collapsed by default to keep the feedback short on phones.
4. `ClarityTrainerPage.tsx` has the `Adopted design` comment with what differs.
5. New `lib/cuts.test.ts`: 8 node:test cases (counts, whole words only, phrases across spaces and line breaks, ordering, marks rejoin to the original text).

Nothing removed or merged. Stored data formats are unchanged (no new keys).

## What I verified
- `lib/cuts.test.ts`: 8 of 8 pass (`node -e "require('jiti')(process.cwd())(...)"`).
- `npx tsc --noEmit -p .`: no errors in the clarity-trainer folders.
- QA (qa019), by screenshot and read-back: live filler line shows the right counts; the marked answer shows the same words, in light and dark; phone and desktop have 0px sideways overflow.
- Error state: submitting with the dummy key shows a plain message ("Add a model profile in Settings > AI...") in a role="alert" box, and the typed text is kept.
- Existing spec `test_setup/e2e/specs/communicate-clarity-trainer.spec.ts`: 6 of 6 pass against 127.0.0.1:8120. I did not change it; the setup screen it covers is unchanged.
- QA filled state: I seeded one fake round and one scored attempt into the qa019 data file (my account only, `sessions-practice.clarity-trainer.json`). I did not touch real data.

## What I did not verify
- The real model flow: scenario generation, evaluation, "Tighten my whole answer", "Show a model answer". The dummy keys make these fail.
- The phone scroll-to-feedback after a real evaluation.
- Screen reader output for the `<mark>` highlights.
- Focus order through the new line (it is plain text, no new control).
- Reduced motion: I added no motion.

## Shared requests
- `ExplainerPageShell` keeps the setup form in a left column while a result is shown. At 1366 this leaves the scenario and feedback narrow. Option: collapse the setup column to a one-line summary once a round exists. Owner: whoever owns the shell.

## Open decisions for the owner
- Setup form first versus a one-tap "Give me a situation" start. I did not change it, because it needs the shell change above and the owner may prefer the form.
- The filler list is fixed and conservative. Words like "I think" or "just" are left out on purpose, because they often carry meaning. Say if you want them in.
- The QA data file now holds the seeded fake round for qa019. Delete it if you want a clean account.

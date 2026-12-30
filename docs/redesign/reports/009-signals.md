# 009 Signal Desk (/think/codes/signals)

## Goal
Learn to tell a hidden code from an odd but innocent message, without raising false alarms.

## What was wrong (partly achieved the goal)
- The only way to decide was to eyeball the text. A Caesar or Atbash message needed pencil and paper.
- A reload or a detour lost every judgement.
- The record was two percentages: no trend, and no hint of which codes slip through.
- The review ended with no next step.
- One set could hide the same sentence in two messages, so solving one gave away the other.

## What changed
- Test bench beside the message: read backwards, first letters, mirror A↔Z, shift back 1 to 25, numbers to letters. It rewrites any message alike, so it never reveals the key.
- A row of eight slips (filled when flagged), larger Clean and Coded buttons, keys 1 and 2 while focus is on the desk.
- The set in progress is kept in this browser (localStorage, per user) and resumes after a reload.
- Discarding a part-judged set now asks first.
- Level cards name the codes used (they replace the select). The default level is the one last marked.
- Review: four counts, one line of advice, code name per message, "Next set", and "Try level N" after a perfect set.
- Record: latest 12 sets and caught-by-code. New optional fields `recent` and `kinds`; old records read unchanged and fill in from the next set.
- No hidden sentence repeats within a set.
- No feature was removed. Codebreaker files and `lib/store.ts` were not edited.

## Verified
- TypeScript (codes files clean), ESLint on the Signal Desk components, `signals.ts` and `probes.ts`.
- `signals`, `signal-rules`, `states`, `probes` and `store` tests pass.
- The Signal Desk spec, rewritten, against the QA server.
- Screenshots at 1366 and 390, light and dark, for idle, playing and reviewed; no sideways overflow or console errors.

## Not verified
- `store.test.ts` passes (5 of 5), but only with jiti aliases for `server-only` and `@`; the plain command in AGENTS.md cannot resolve them.
- No screen reader run, no contrast measurement, no real phone, no test with learners.
- Level 3 and the perfect-score "Try level" button were not looked at on screen.

## Shared requests
None.

## Open decision for the owner
The test bench makes the practice about choosing what to test, not decoding by hand. If you also want an unaided mode, it could be a switch that hides the bench.

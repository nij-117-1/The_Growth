# 043 Fill in the Blank (/linguistic/language-tester/fib)

Goal: help a learner recall the word, not just recognise it. Someone opens it to type the missing word, get a clue when stuck, see where they went wrong, and retry what they missed. Verdict on the old page: Partly. The practice loop worked, but the gap was a bare "___" with the answer box detached below it, help was all-or-nothing, and a finished set ended with only a status line.

## What was wrong
- The blank was plain text, and the input sat under the sentence, so the learner had to map one to the other.
- Help had two steps: a hint or the full answer. There was no step in between that keeps recall going.
- Once all sentences were done, the set ended with a count and two buttons in the footer. Nothing said what was missed or what to do next.
- Every sentence stayed a full card after it was right, so a finished set of five was long to scan.
- The empty state said each sentence has "a translation". The data only has a context clue.

## What changed
- The answer field sits in the gap, inside the sentence (`FibQuiz.tsx`, `FibCard`). Sentences with no gap keep the field below them.
- Help goes in steps: Show hint, then First letter (shows the first letter, underscores and the letter count), then Show answer. Grading is unchanged.
- Correct sentences shrink to one line with "Correct" and Listen.
- When every sentence is done, a summary card shows the score, each missed sentence with the word in bold, Retry missed (n), and Start over. The footer keeps only the count.
- Start over is in the footer only while the set is part-done.
- Empty state copy now matches the tool, and says to choose a pair first when none is set (`FibPage.tsx`).
- New pure helpers in `lib/fib-progress.ts` (gap split, letter hint, letter count, summary): `lib/fib-progress.test.ts`, 6 tests.
- Adopted-design comment on `FibPage`.
- Spec `linguistic-language-tester-fib.spec.ts`: updated the gap assertions and added tests for First letter and the summary with Retry.

## Verified
- Type check (`npx tsc --noEmit -p .` in webui): 0 errors at the last run.
- `node:test` for fib-progress, fib-output, fib-schemas and text: all pass.
- Playwright, fib spec on the QA server (8120): 8 of 8 pass.
- Screenshots (qa043, fake data, no model calls): empty, part-filled, and finished, at 1366 and 390, light and dark. No sideways overflow and no console errors. Read the images and fixed one thing: each card had extra top space from the shared Card padding; it is now zeroed in this file only.

## Not verified
- Real model grading and real hint quality (QA dummy keys fail, so the filled states use fake saved results).
- Screen reader and full keyboard walk-through. Focus rings use the shared Button styles.
- Retry and Start over on phone sticky bar in the QA screenshot (the dev badge covers the left chevron there).
- Language Quiz (042) is in the same folder and not touched by this work.

## Shared requests
- `TesterLayout` (shared by the three testers): on phones the settings form still comes before the sentences. "View last result" is there, but a finished set would be better shown first. Not changed here.
- `ToolLanguagePair` and the disabled example chips: with no pair chosen the page is blocked behind a single link. Offering the pair choice in place would help.

## Open decisions for the owner
- Should Show answer count as a mistake for learner memory? Today only a wrong typed answer is saved (existing behaviour, kept). The summary says "Not right yet", so it does not claim the word was saved.
- Should the settings form stay above the sentences on phones (current, shared layout), or should a finished or started set come first?
- `PROGRESS.md` was not edited (shared file). 043 is still `[~]`.

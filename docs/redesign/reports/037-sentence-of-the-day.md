# 037 Sentence of the Day

Route: /linguistic/sentence-of-the-day. QA account: qa037 (fake data only).

## Goal
Give one useful sentence a day in the language being learned, and take the learner through hear, guess, understand, and say it from memory. The page should bring them back each day and show that they are making progress.

## Is it achieving it
Partly. The lesson steps work and the options sit above the button on phones. But nothing records that the learner said a sentence from memory, the recall step ends with no next action, and no view shows the days so far. Every day looks the same.

## What was wrong
- The recall step checked the typed answer and stopped. Nothing was saved.
- No progress view, so there was no reason to come back.
- Earlier sentences were a plain list with no sign of which had been practised.

## What changed
- "Mark as practised" on the recall step, after the typed check. It saves the day on that sentence (`practised_on`). A second press keeps the first day.
- "Last 7 days" strip under the options: a check for a day said from memory, a dot for a day with a sentence, a dashed ring for none. The copy never counts misses.
- Earlier list and the result's meta line show "Practised".
- New: `actions/practise.ts` (server action, owner from the session, input checked with zod), `lib/progress.ts` (pure), `components/results/PracticeWeek.tsx`.
- `practised_on` defaults to "" so stored sentences from earlier versions still parse.
- Kept: layout, options, AI labelling and data notice, Listen, Save word, Copy, Download, the shared shell, and every existing feature. Nothing removed.
- The adopted-design comment is on `SentenceOfTheDayPage.tsx`.

## Verified
- `tsc --noEmit`: no errors in the sentence-of-the-day folders.
- `node:test`: `progress.test.ts` 8 pass, `format.test.ts` 7 pass, `recall.test.ts` 9 pass.
- Existing Playwright spec `linguistic-sentence-of-the-day.spec.ts`: 5 of 5 on 127.0.0.1:8120.
- Browser run on qa037 at 1366 and 390: open an earlier sentence, meaning, recall, typed check, mark. The mark reached the store file, and the strip and list updated. No console errors, no sideways overflow.
- Generate error with dummy keys: plain message inside the form, typed input kept, at 1366 and 390 (dark at 390).
- Screenshots light and dark at 1366 and 390: empty state, filled state with strip, recall before and after marking.
- Found and fixed during QA: the strip waited about 3 seconds for the server refresh on the dev server, so the page now applies the marked copy straight away. The strip also used single weekday letters (T, S repeated), so it now shows date numbers.

## Not verified
- A successful new sentence from the model (no model in QA; only faked stored data).
- Screen reader and a full keyboard walk-through. The new controls use the shared Button and focus styles, not checked by hand.
- Contrast of the strip tints (not measured).
- Changing the language pair with practised sentences in the store.
- `markSentencePractisedForCurrentUser` has no unit test: it imports `server-only`, which the plain jiti command cannot resolve (known issue).
- `types/index.test.ts` fails with "Cannot find module '@/lib/random-choice'". That import was already in `types/index.ts` before this change. I did not fix it.
- Type errors in `features/linguistic/everyday/lib/progress.test.ts` (3). That folder belongs to another agent.

## Shared requests
None.

## Open decisions for the owner
- Marking is a manual choice after the typed check. Auto-marking when the check is correct would be faster, but could feel like a test. I left it manual.
- White text on the primary green (open from 001) still applies to the Get button and Check.

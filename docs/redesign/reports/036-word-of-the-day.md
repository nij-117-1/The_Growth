# 036 Word of the Day (/linguistic/word-of-the-day)

Goal: one word a day in the learner's target language. They hear it, understand it, use it in a sentence, and recall it later. Who: a learner with a language pair. What they need: the word now, and proof they are keeping up.

Achieving it: Partly. The word itself and its parts (meaning, how to say it, example, practice box, save) were already good. The phone showed the options first and the button below them, so the word was far down the page. The desktop empty state was one sentence. Nothing showed progress over time. A returning learner saw an empty panel even with saved words.

## What was wrong
- Phone first screen: the optional choices were open on a first visit (the shared OptionalFields opened itself), pushing "Show today's word" down.
- Empty state: a single paragraph, with the example only in text.
- No view of recent days or of how many words were learned.
- Returning visit: the result panel said "No word yet" although the account had saved words.

## What changed
- Options are now a closed native disclosure (`components/results/OptionsDisclosure.tsx`). It opens by itself only when a saved choice is not the default or a field has an error. Its summary is 44px tall on phones.
- New "Last 7 days" strip (`components/results/WeekProgress.tsx`): seven cells, filled where a word was learned, with the count of days and total words. Shown only when there are saved words. Counts only, no penalty for missed days. Hidden until the learner's date is known, so server and client markup match.
- New sample word (`components/results/WordExample.tsx`), labelled "Example, not today's word". It fills the empty desktop result and the phone form page on a first visit.
- Returning visits show the latest saved word in the result panel (display only; nothing is written). The existing note says when the word is from an earlier day.
- Pure logic in `lib/progress.ts` with `lib/progress.test.ts` (5 tests).
- Adopted-design comment added above `WordOfTheDayPage`.
- Removed: the OptionalFields use and the EmptyResult use on this page. Nothing else was removed. Props, storage keys and the server action are unchanged.

## Verified
- `npx tsc --noEmit -p .` from webui: exit 0, no errors anywhere.
- `progress.test.ts`: 5 of 5 pass (node:test).
- Existing spec `linguistic-word-of-the-day.spec.ts` on QA: 6 of 6 pass, unchanged.
- Screenshots on QA (account qa036) at 1366 and 390, light and dark: first visit (empty) and filled (fake saved words). No sideways overflow.
- Interaction script: options open on click, summary 44px tall, phone "View word" opens the saved word, no page errors.
- Read on screen: the phone button sits right under the pair notice; the week strip and today's ring are visible in both themes.

## Not verified
- Model output: QA has dummy keys, so "Show today's word" and "Check my sentence" were not run. The filled state uses fake stored words.
- Language pair: the QA account has none, so the button stays disabled. Success after a real generate is not seen.
- Screen reader, full keyboard walk-through, contrast measured (not measured; the primary-green question in the foundation report still applies), reduced motion, tablet width.
- One React warning ("state update on a component that hasn't mounted") appeared once in a dark phone run after a sync. Two reruns were clean. Not traced to this page.
- Fake QA data: created `/tmp/opencode/qa/data/user-data/qa036/word-of-the-day.json` (three made-up days). Remove it before real use.

## Shared requests
- `features/learning/explainer/components/OptionalFields.tsx`: it opens itself on a first visit with no saved draft. The likely cause is that the default select values appear after the baseline is taken, so the "value changed" check fires. Not confirmed in code. A fix belongs in that shared file; this page avoids it with its own disclosure.

## Open decisions for the owner
- Returning learners see their latest saved word by default. Say if you would rather start on the empty state.
- The week strip counts days with a word in any language, and words are de-duplicated before they reach the page, so a repeated word on a later day does not mark that day. Fix if you want every day counted.

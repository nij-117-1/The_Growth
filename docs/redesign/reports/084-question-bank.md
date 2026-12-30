# 084 Question Bank: /remember/memory-questions (+ [id])

Goal: a learner saves recall questions, sees which topics need review, and starts a quiz with as few steps as possible. Today's page: the generate form is first, then the list. The detail page reveals the answer and stops there.

## Was it achieving the goal? Partly
- Generating and writing questions worked, and the list and search were clear.
- An empty bank was a dead end: a generic card and a text hint, with no example to act on.
- Nothing showed progress. Every row said "Due now", and the detail page said "Not quizzed yet" with no history.
- After "Show answer" there was no next step.

## What changed
- Empty bank: a shared EmptyState with a one-tap "Use the water cycle example" button. It fills the topic and content only. Nothing is sent to the model until Generate is pressed. Focus moves to the content box.
- Topics: a "Topics (n)" block above the list (`components/TopicShelves.tsx`). Each topic shows its question count, due count, how many are known well (box 3 or higher), and a bar. Tapping a topic filters the list and shows as pressed. Its "Quiz" button opens the quiz for that topic. Open by default for four topics or fewer, collapsed otherwise. Phones get one compact row per topic.
- Rows: the recall line "Not quizzed yet" or "Recalled x of y times" is added to each question.
- Detail: once the answer is shown, a "Quiz this topic" button sits next to "Hide answer". The recall line uses the same wording as the list.
- Not found page (`[id]/page.tsx`) uses the shared EmptyState.
- New `lib/topics.ts` (pure: topic summaries, recall line, percent) with `lib/topics.test.ts` (6 tests).
- README lists the new behaviour.
- Nothing removed. The filter select, search, pagination, the phone quiz bar, edit and delete are unchanged.
- The adopted-design comment is above `QuestionBankPage`.

## Verified
- Type check: `npx tsc --noEmit -p .` from webui has no errors at all.
- `node -e "require('jiti')..."` on `topics.test.ts`: 6 of 6 pass.
- Playwright (`E2E_BASE_URL=http://127.0.0.1:8120`, workers 1), both memory-questions specs: 12 of 12 pass. The spec was updated for the new screen (see below).
- Screenshots, account qa084, as the list (8 questions, history added), at 1366 and 390, light and dark, and the empty bank at both widths, and the detail page with the answer shown. No sideways overflow at any size. Quiz-link height is 44px on phones.
- Example button: fills content, topic and focus. Generate with the dummy key shows the existing alert ("Add a model profile…") and keeps the typed text.

## Not verified
- A filled generation success state: there is no working model in QA.
- Keyboard walk-through, screen reader, and the 1024 tablet width.
- Contrast was not measured. The progress bar and the muted text use existing tokens.
- Long topic names (80 characters) were checked by reading the code only.
- The Next.js dev badge covers the phone "Your text is sent…" line in screenshots. This is the dev overlay only.

## Spec changes
- Question-name links are matched from the start of the name. Topic-card links are named "Quiz …", and a topic with no label equals the question text, so the old substring match hit two elements.
- The generate test retries the fill until the button enables. Typing before hydration was lost, which made it flaky (this was seen once).
- New tests: a topic card filters and links to its quiz; the detail page after "Show answer" shows "Quiz this topic".

## Data
- QA data for qa084 only (`/tmp/opencode/qa/data/memory-questions.json`): created a fake master subject and 8 fake questions, removed 7 duplicates from a first seed run, and set review history on 3 of them. Not real user data. The copy used for the empty-bank screenshot was restored afterwards.
- I replaced the expired qa084 login state file (`/tmp/opencode/qa/state/qa084.json`). The old one is in my work folder.

## Shared requests
None.

## Open decisions for the owner
- "Known well" means box 3 or higher, which is a review gap of about a week. Say if you want a different threshold.
- The topic block is open by default for four topics or fewer. Say if you want it always collapsed.
- Topics cannot be renamed or deleted as a group. That was not possible before either, and it is not added here.

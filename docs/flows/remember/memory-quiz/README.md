# Memory Quiz

## Summary

The Memory Quiz asks you the questions from your Question Bank that are due today, one at a time, in random order. For each question you try to recall the answer in your head, then show it, and say whether you knew it or missed it. Your answer sets when the question comes back: a miss brings it back straight away, and a correct answer pushes it further out.

If nothing is due, the quiz says you are caught up and offers **Practise early**, which asks questions that are not due yet. Early answers do not change their schedule.

Terms:

- **Due**: the question's review time has come.
- **Early practice**: answering questions before they are due. A correct answer does not move the schedule.
- **Session counts**: Knew, Missed, and Skipped for this browser tab. Not saved to your record.
- **Topic**: the group a question belongs to (the question's label).

## Where it is reached

- Navigation: Remember category, "Check" group, "Memory Quiz". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Addresses:
  - `/remember/memory-quiz`: all topics.
  - `/remember/memory-quiz?topic=<name>`: one topic only.
- Reached from: Spaced Revision (Today: "Start quiz"), the Question Bank ("Start quiz (N due)" and "Quiz this topic"), and Memory Drills ("Open review" after saving your own item).
- Old addresses: `/learning/memory-quiz/:path*` is a permanent redirect to `/remember/memory-quiz/:path*` (`webui/next.config.ts`).

## Sub-apps, tabs, and modes

- **All topics**: the default quiz, across the whole bank.
- **One topic**: `?topic=<name>`. The quiz uses only that topic. The topic chooser lists each topic with its count of due questions.
- **Due mode**: the normal quiz. Questions that are due.
- **Early mode** ("Practise early"): questions not yet due. Started from the caught-up panel. Ends with "No more questions to practise early" when every non-due question has been shown in the run.

The quiz has no tabs of its own. It shares the Memory tab bar with the other Memory pages.

## Access

- Sign-in is checked on the server before the quiz loads and on every answer.
- The quiz only uses questions for the active master subject. Without one, the bank is empty and the quiz shows its empty state.
- Each answer is saved by a server call. Typed answers are not saved.

## Exits and outcomes

- **Question Bank** link (from the quiz and the empty states) → `/remember/memory-questions`.
- **Quiz all topics** (from the topic empty state) → `/remember/memory-quiz`.
- **Go to Question Bank** (empty bank) → `/remember/memory-questions`.
- **Back to due questions** (early mode) → due mode.
- Session counts reset when the tab is closed (session storage).

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, AI and external calls.
- [flow.md](flow.md): the quiz, its modes and states, and page specs.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): what the quiz reads and writes, and the session counts.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related: [Question Bank](../question-bank/README.md), [Spaced Revision](../spaced-revision/README.md), [Memory Drills](../memory-drills/README.md).

## Open questions

- The rule that the quiz picks questions at random among the due ones is read from `review.ts` (`pickQuestion`); the distribution was not measured.
- The typed-answer suggestion ("Suggestion from a simple text match") is a text comparison in `compare.ts`, not a judgement of meaning.
- Phone layout was read from class names, not run.

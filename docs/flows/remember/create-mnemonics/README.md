# Create mnemonics

## Summary

Create mnemonics turns a list of facts into memory aids. You paste what you must remember (for example the planets in order, or Spanish verbs), choose a memory technique, and the AI returns a short hook for each item, a short explanation of why the technique works, and a retention plan (when to review and what to do). You can test yourself on the hooks, tick off plan steps, save the set for spaced review, and download the plan as a calendar file.

Terms:

- **Mnemonic**: a memory aid that links an item to a picture, a word, or a story.
- **Memory hook**: one mnemonic for one concept. Each result has one hook per item.
- **Technique**: the method the AI uses (for example Method of Loci or Acronyms). "Best Fit" lets the AI choose.
- **Retention plan**: a list of review steps, each with a "when" and a "task".
- **Master subject**: the subject you are studying. A saved set is tagged with it.

## Where it is reached

- Navigation: Remember category, "Practise" group, "Create mnemonics". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Address: `/remember/memory-helper`.
- Also reached from: Spaced Revision (the "Create a set" button, the empty-state "Create mnemonics" button), and Today (when nothing is saved yet).
- Old addresses: `/learning/memory-helper/:path*` is a permanent redirect to `/remember/memory-helper/:path*` (`webui/next.config.ts`).

## Sub-apps, tabs, and modes

- The page has no sub-apps. It shares the Memory tab bar (Today, Question bank, Saved sets, Create mnemonics) with the other Memory pages.
- **Result view** (after generation): the hooks, explanation, retention plan, and calendar download on the same page. Two modes for the hooks: shown, or hidden for "Test myself".

## Access

- Generation and saving check sign-in on the server (`validateIdentity()`).
- Saving a set needs an active master subject. Without one, saving fails with "Choose a master subject first from the Learn page."
- Generation itself does not need a subject, but the AI call adds the active subject as background for the model (see architecture).

## Exits and outcomes

- **Save for revision** → the set appears in Spaced Revision. The button then changes to a link "Test yourself on this set".
- **Test yourself on this set** → `/remember/memory-revision/<id>`.
- **Download calendar (.ics)** → a calendar file (no page change).
- **Reset** / **Clear** → clears the form (and the on-screen result for this run).
- **Example buttons** ("The 8 planets", "Spanish ser, estar, ir") → fill the form and run it.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, AI and external calls.
- [flow.md](flow.md): the page, its states, and page specs.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the form draft, the generated result, and the saved set.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related: [Spaced Revision](../spaced-revision/README.md), [Question Bank](../question-bank/README.md), [Memory Quiz](../memory-quiz/README.md).

## Open questions

- The AI model's output is checked by the schema only. Whether the hooks are accurate was not tested.
- The calendar file's day offsets were read from `ics.ts` (`parseStepOffset`, `parseMonthOffset`); not opened in a calendar app.
- Layout at phone widths was read from class names, not run.

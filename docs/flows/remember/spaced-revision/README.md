# Spaced Revision

## Summary

Spaced Revision is the daily review list for the things you saved to remember. It shows what is due today: saved mnemonic sets (from Create mnemonics) and quiz questions (from the Question Bank). From the list you open one set at a time, try to recall it, and grade how well you remembered it. The grade sets when the set comes back.

"Spaced repetition" means reviewing an item just before you would forget it, with the gap growing each time you remember it. "Due" means the review date has arrived.

## Where it is reached

- Navigation: Remember category, "Start here" group, item "Spaced Revision". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Addresses:
  - `/remember/memory-revision`: Today (the due list).
  - `/remember/memory-revision/sets`: Saved sets (the full list).
  - `/remember/memory-revision/[id]`: one saved set, for review and editing.
- Old addresses (permanent redirects in `webui/next.config.ts`):
  - `/learning/memory-revision/:path*` goes to `/remember/memory-revision/:path*`.
- Listed as moved or folded in `app-categories.ts`: `/learning/memory-revision`, `/learning/memory-revision/sets`, and `/remember/memory-revision/sets` (folded into Spaced Revision, so the Saved sets page has no separate menu item).

## Sub-apps, tabs, and modes

- **Today** (`/remember/memory-revision`): the due list. Shares the parent's data and design.
- **Saved sets** (`/remember/memory-revision/sets`): every saved set, due ones first. Shares the parent's data and design.
- **One set** (`/remember/memory-revision/[id]`): the review screen, with edit and delete. Shares the parent's data and design.
- **Memory tab bar**: Today, Question bank, Saved sets, Create mnemonics. It appears above every page under the Memory layout (`webui/src/features/learning/memory/components/MemoryLayout.tsx`). It does not appear on Memory Drills or the Memory Palace, which use a different layout.

## Access

- The Remember area layout calls `validateIdentity()` (the server checks that you are signed in) and `getMasterSubjectScope` (which master subject is active). Source: `webui/src/app/(authenticated)/remember/layout.tsx`.
- **Master subject**: the subject you are studying (for example a language or a skill), chosen on the Learn page. Sets are tagged with it. Sets from other subjects do not show.
- Saving a set with no active subject fails with "Choose a master subject first from the Learn page."

## Exits and outcomes

- **Start review** (on Today or in the due banner) opens the first due set.
- **Next set** / **All saved sets** after a grade, depending on whether more sets are due.
- **Create a set** goes to `/remember/memory-helper`.
- **Create mnemonics** (empty state) goes to `/remember/memory-helper`.
- **Start quiz** (Today, when questions are due) goes to `/remember/memory-quiz`.
- **Question Bank** (tab) goes to `/remember/memory-questions`.
- **Missed items** are added to the Question Bank. If that fails, the grade is still kept (see `flow.md`).

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, AI and external calls.
- [flow.md](flow.md): pages in order, with page specs and on-screen text.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the saved set record, its fields, and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related apps: [Memory Quiz](../memory-quiz/README.md), [Question Bank](../question-bank/README.md), [Create mnemonics](../create-mnemonics/README.md), [Memory Drills](../memory-drills/README.md), [architecture of the webui](../../../webui/architecture.md).

## Open questions

- Layout at phone and tablet widths was read from class names, not run in a browser.
- The `recall.ts` check (typed words against hooks) is described from its file header only; its exact matching rule was not traced.
- The daily limit of 10 new sets (`DEFAULT_NEW_PER_DAY` in `queue.ts`) is confirmed in code; whether a learner can change it in the UI was not found.

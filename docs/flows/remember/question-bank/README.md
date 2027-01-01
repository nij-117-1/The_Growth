# Question Bank

## Summary

The Question Bank holds the questions you recall from your own content. You can paste notes and have the AI write recall questions from them, or write a question yourself. Each question has an answer. The questions are reviewed with the Memory Quiz, which brings back a question sooner after a miss and later after each correct answer.

Terms:

- **Question bank**: your saved questions and answers, grouped by topic (the "label").
- **Topic** (or label): a group name for questions from one piece of content. If you leave it empty, the first part of the content is used.
- **Box**: the review level of a question (0 to 5). A correct answer moves it up; a miss sends it back to 0.
- **Due**: the question's review time has come.
- **Recall**: answering from memory before you see the answer.

## Where it is reached

- Navigation: Remember category, "Practise" group, "Question Bank". Source: `webui/src/features/navigation/lib/app-categories.ts`.
- Addresses:
  - `/remember/memory-questions`: the bank, with the generator and the add form.
  - `/remember/memory-questions/[id]`: one question, with edit and delete.
  - `/remember/memory-questions?topic=<name>`: the bank with the generate form filled with that topic.
- Reached from: Spaced Revision's Memory tab bar, Today (when questions are due or none exist), the Memory Quiz ("Question Bank" link), and Memory Drills ("Now use it on something of yours").
- Old addresses: `/learning/memory-questions/:path*` is a permanent redirect to `/remember/memory-questions/:path*` (`webui/next.config.ts`).

## Sub-apps, tabs, and modes

- **Bank list** (`/remember/memory-questions`): search, topic filter, topic shelves, and the list. Shares the Memory tab bar.
- **Generate new questions** (a collapsible section on the bank page): content, topic name, count, and question type. Open when the bank is empty or when a topic link is used.
- **Write your own question** (a collapsible section on the bank page): question, answer, topic.
- **One question** (`/remember/memory-questions/[id]`): recall, then show the answer; edit; delete.

## Access

- Every page checks sign-in on the server and loads only the questions for the signed-in user and the active master subject.
- Generating and adding questions need an active master subject. Without one, the action fails with "Choose a master subject first from the Learn page."
- Generation sends your pasted content to the AI model (see architecture).

## Exits and outcomes

- **Start quiz (N due)** / **Start quiz** → `/remember/memory-quiz`.
- **Quiz this topic** → `/remember/memory-quiz?topic=<name>`.
- Each question row → `/remember/memory-questions/<id>`.
- On the question page: **All questions** or **Question Bank** goes back to the list. Delete returns to the list (not traced in detail).
- Missed items from Spaced Revision arrive here as new questions, due now.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request path, AI and external calls.
- [flow.md](flow.md): pages, the generate and add flows, and page specs.
- [design.md](design.md): layout, patterns, colour roles, interaction rules.
- [data.md](data.md): the question record, its fields, the review rules, and the lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and checks.
- Related: [Memory Quiz](../memory-quiz/README.md), [Spaced Revision](../spaced-revision/README.md), [Create mnemonics](../create-mnemonics/README.md), [Memory Drills](../memory-drills/README.md).

## Open questions

- The question type list is fixed (five types and "Other"); whether "Other" values are reused was not traced.
- The deletion path of a question (what the list shows after delete) was not traced in full.
- Phone layout was read from class names, not run.

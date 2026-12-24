# Story Sayer (`/learning/story-sayer`)

A topic becomes a story. Further topics and subtopics continue the same story.

- `lib/ledger.ts`: the rules that keep the crux (facts append-only, personas fixed, links between known terms, quote check). Start here to change guarantees.
- `lib/generate.ts`: prompt and output schema.
- `lib/store.ts`: per-user JSON, namespace `story-sayer`.
- `actions/threads.ts`: start, add, rewrite or remove the latest chapter, review, delete.
- `components/`: start form, thread view, crux, connections and recall panels.

Limits: 12 chapters per story, 100 stories per user. Only the latest chapter can change, because later chapters build on earlier ones.

The quote check shows that a sentence is in the story. It does not show the fact is true.

Test: `node -e "require('jiti')(process.cwd())('./src/features/learning/story-sayer/lib/ledger.test.ts')"`

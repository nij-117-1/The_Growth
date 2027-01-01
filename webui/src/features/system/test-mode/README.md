# Test mode

Practice and test for MCQ sets (F3). Rules: `docs/leveling/GAME_RULES.md`, sections "XP" and "Practice mode and Test mode".

- `lib/time.ts`: time limits (Easy 45 s, Normal 60 s, Hard 90 s, Expert 120 s per question, plus extra time), the late rule (30 s grace), the clock text. Pure.
- `lib/grading.ts`: grades a set from the stored answer key. Help counts: a hint and each wrong try halve or remove the credit for that question; an answer shown counts 0. Pure.
- `lib/gate.ts`: after a test under 70% on a subskill, one practice is needed before the next test. Pure.
- `lib/set-entry.ts`: the one log entry per set. No entry when late. The label is neutral, never the topic. Pure.
- `lib/mcq-context.ts`: what the form shows for a subskill (stage, last result, gate). Pure.
- `lib/sets-store.ts`: saved sets, server-only. The answer key is kept here, so the browser never grades. Finishing is a conditional write: a set is recorded once.
- `lib/finish.ts`: finishes a set: grade, record once, then the log entry and the subskill result. A failed log or stage write keeps the result and is reported as a warning; "Save again" repeats only that part.
- `actions.ts`: server actions: the active skill, a subskill's context, and finish. Each takes the user from the session.

The generate action is `practice/testing-portal/actions/generateMcq.ts`. It saves the set, starts the test clock on the server, and runs the gate before a test.

Tests: run from `webui/` with `node scripts/run-test.cjs <file>`. That runner stubs `server-only` and resolves `@/`. The pure files are `lib/time`, `lib/grading`, `lib/gate`, `lib/set-entry` (in `lib/test-mode.test.ts`). `lib/finish.test.ts` runs the real file store in a temp `DATA_DIR`, with made-up data.

Not yet: the extra time choice is on the MCQ form, not in Settings. The rule is the same.

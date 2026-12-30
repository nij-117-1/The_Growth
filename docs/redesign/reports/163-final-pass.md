# 163 Final pass: widths, overflow, dark mode and type check

Goal: check redesigned pages for sideways overflow, console errors, dark mode and type errors. No feature changes.

## Type check

`npx tsc --noEmit -p .` in webui/: no output, exit 0. Clean.

## Unit tests (pure logic)

186 `*.test.ts` files cited in or matching the reports.

- Plain jiti: 132 pass, 54 fail. 21 fail on `server-only` (known). 31 fail on unresolved `@/` imports, because plain jiti ignores tsconfig paths.
- Same 54 with jiti aliases (`@` to src, `server-only` to a stub, kept in /tmp): 50 pass, 4 fail.

Real failures, not fixed, cause not confirmed:
- gym/create/lib/store.test.ts: "damaged file is not overwritten by an update" (AssertionError).
- learning/pareto-topics/lib/store.test.ts: "legacy untagged lists" (TypeError, path undefined; maybe a test env var).
- practice/confidence-builder/lib/store.test.ts: "corrupt log file throws" (AssertionError).
- reader/lib/store.test.ts: "own documents" fails with "Choose a master subject on Learn before adding a PDF." Maybe the test sets no subject after the report 072 change.

## Overflow and console errors (QA server)

15 routes at 1366 and 390. Every view: sideways overflow 0, console errors 0.

- /think, /communicate/debate, /linguistic/today, /create/studio, /learn/reader, /remember/memory-quiz, /test-yourself/mcq, /personal/feel, /work/career, /dashboard, /chat/agents, /admin, /gym, /tasks: all clean. Redirects are normal (/admin to /admin/users, /general/rss to /viewer).
- /general/rss (qa145): first desktop run was not signed in; rerun passed with 0 and 0. Sign-in flake.
- Dark: /think (desktop and phone), /gym (desktop and phone): clean.

Screenshots viewed (3): think dark phone, gym dark desktop, rss light phone. The Next.js dev badge overlaps content on the phone dark shot. It is a dev overlay, not an app bug.

## Fixed

Nothing. Only this report was written. No repo files changed, no git writes, data folders and both servers untouched.

## Still failing

- The 4 unit tests above.
- 52 tests need the alias harness to run correctly (21 server-only, 31 `@/`).

## Not checked

- Tablet widths, keyboard, screen reader, reduced motion.
- Filled and error states beyond the default screenshots.
- Dark mode on most routes.
- The other 2 of the 5 allowed PNGs.
- Whether the unit tests wrote into webui/data (exists, git-ignored; not inspected or deleted).

## Unit test fixes

All four files now pass under the alias harness (`/tmp/opencode/testharness/run.js`):

- gym/create/lib/store.test.ts: 6 of 6 pass (was 4 of 6).
- learning/pareto-topics/lib/store.test.ts: 11 of 11 pass (was 9 of 11).
- practice/confidence-builder/lib/store.test.ts: 11 of 11 pass (was 8 of 11).
- reader/lib/store.test.ts: 8 of 8 pass (was 3 of 8).

`npx tsc --noEmit -p .` in webui/: no output, exit 0.

Causes (the report named one failure per file; the harness showed more):

- gym/create, pareto-topics and confidence-builder: the tests relied on a `DATA_DIR` set by a runner, `/tmp/opencode/run-test.cjs`, which no longer exists. Without it the store wrote to `webui/data/user-data`. Test usernames repeat on every run (for example `alice-1`, `store-sets-user`), so files from earlier runs leaked into later ones. The damaged-file checks read `DATA_DIR`, which was undefined (the "path" TypeError). The confidence-builder corrupt-file check looked in the wrong folder, so no rejection happened.
- reader: since report 072, `addDocument` refuses a PDF without an active master subject. The tests never set one.

Changes (test files only; no store, shared code or assertion changed):

- The three user-data tests set `USER_DATA_DIR` to a fresh `mkdtemp` folder, as other tests in the repo do, and read file paths from that folder.
- reader/lib/store.test.ts: an `activateSubject` helper runs before each upload. The "untagged when no subject is active" case is now "refused when no subject is active" (checks the `ReaderError` message and that nothing is listed), followed by the existing tagging check.

Not done:

- `webui/data/user-data` from earlier runs is still there. Not deleted.
- The plain command `node -e "require('jiti')(process.cwd())(...)"` still fails on these files because of `server-only` and `@/` imports. That needs the alias runner, which lives in shared test tooling, so I left it alone.
- Data formats unchanged.

# Node and TypeScript testing guide

## Tools
- Use what existing tests use. `node:test` with `node:assert/strict` needs no install.
- If the project has no tests: Vitest for unit and component tests, Playwright for UI and end to end, Supertest or Playwright's request fixture for HTTP APIs. Cypress only if already used.
- Async React Server Components cannot be unit tested in Vitest or Jest; cover them end to end.

## Data safety guard
Adapt the variable names to the ones the code really reads, and add every other data target.
```js
// test-setup.mjs, loaded before any test: node --import ./test-setup.mjs ...
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(os.tmpdir(), "app-test-"));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));

// Never inherit DATABASE_URL. The fallback points nowhere, so nothing real is reached.
const db = process.env.TEST_DATABASE_URL ?? "mongodb://127.0.0.1:1/unset_test";
const url = new URL(db);
if (!["localhost", "127.0.0.1"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  throw new Error("Refusing to run: TEST_DATABASE_URL is not a local _test database");
}

Object.assign(process.env, { DATA_DIR: dir, DATABASE_URL: db, OPENAI_API_KEY: "test-dummy" });
globalThis.fetch = async () => {
  throw new Error("Unexpected network call in a test");
};
```
- The `fetch` block does not stop `node:http` or database drivers, so fake those clients too.
- Static imports run before the test file's own code. Set variables in the preload file, or import the code under test with `await import()`.
- For Vitest, put the same code in `setupFiles`; for Playwright, set the variables in `webServer.env` with `reuseExistingServer: false`.

## Patterns
- Cases in a table: `for (const c of cases) test(c.name, () => ...)`, or `test.each` in Vitest and Jest.
- Time and randomness: pass them in, or use `mock.timers` from `node:test`.
- Fakes: pass a fake client into the function, or use `mock.method`. Restore after each test.
- Types: no `any` in tests or fakes.

## Commands
- `node:test` in plain JavaScript: `node --import ./test-setup.mjs --test`
- TypeScript: use the project's documented command (for example through `jiti` or `tsx`) and add the `--import` flag.
- Vitest: `npx vitest run`. Playwright: `npx playwright test`.

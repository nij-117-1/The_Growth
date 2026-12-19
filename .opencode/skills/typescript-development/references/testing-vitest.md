# Testing with Vitest

If the project already uses Jest or `node:test`, keep it. The patterns carry over; only the mocking API names differ (`jest.fn` instead of `vi.fn`).

## Setup
```
npm i -D vitest @vitest/coverage-v8
```
```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**"],
      exclude: ["src/**/*.test.ts", "src/index.ts"],
      reporter: ["text", "lcov"],
    },
  },
});
```
Run once, not in watch mode, in CI and when verifying: `npx vitest run`. Check the installed Vitest version's docs for option names.

## Structure of a test
```ts
import { describe, it, expect, vi } from "vitest";
import { createOrderService } from "./order.service.js";

describe("getOrder", () => {
  it("returns the order when it exists", async () => {
    const repo = { findById: vi.fn().mockResolvedValue({ id: "o1" }) };
    const svc = createOrderService({ repo, clock: () => new Date("2025-01-01") });

    await expect(svc.getOrder("o1")).resolves.toEqual({ id: "o1" });
    expect(repo.findById).toHaveBeenCalledWith("o1");
  });

  it("throws NotFoundError when missing", async () => {
    const repo = { findById: vi.fn().mockResolvedValue(null) };
    const svc = createOrderService({ repo, clock: () => new Date() });

    await expect(svc.getOrder("nope")).rejects.toThrow(/not found/);
  });
});
```
Arrange, act, assert. One behavior per test. Name the test after the behavior, not the function.

## Parametrized tests
```ts
it.each([
  ["8080", { ok: true, value: 8080 }],
  ["0", { ok: false, error: "invalid port: 0" }],
  ["abc", { ok: false, error: "invalid port: abc" }],
])("parsePort(%s)", (input, expected) => {
  expect(parsePort(input)).toEqual(expected);
});
```

## What to cover
- The happy path, each edge case (empty, max, boundary), and each error path.
- Schema tests: accepted and rejected inputs.
- Behavior that was once a bug (a regression test that fails without the fix).

## Mocking
- Prefer passing fakes through parameters (see `node-service-structure.md`). It needs less mocking machinery.
- Module mocks: `vi.mock("./mailer.js", () => ({ send: vi.fn() }))`. Mock where the module is imported from.
- `vi.spyOn(obj, "method")` for a single method; `restoreMocks: true` cleans up.
- Environment variables: `vi.stubEnv("KEY", "value")` and `vi.unstubAllEnvs()` in `afterEach`.
- Do not mock what you do not own without a thin wrapper. Wrap the SDK in your own module and mock the wrapper.

## Time and randomness
```ts
import { beforeEach, afterEach, vi } from "vitest";

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2025-01-01T00:00:00Z")); });
afterEach(() => { vi.useRealTimers(); });
```
Advance with `await vi.advanceTimersByTimeAsync(1000)`. Never use real `setTimeout` waits.

## HTTP tests
For Express, Fastify, or Hono apps, build the app without calling `listen`, and test with `supertest` or the framework's inject helper. Mock the repository, not the HTTP layer.
```ts
import request from "supertest";
import { buildApp } from "../src/app.js";

it("returns 400 for an invalid body", async () => {
  const res = await request(buildApp()).post("/orders").send({});
  expect(res.status).toBe(400);
});
```

## Type tests
```ts
import { expectTypeOf } from "vitest";
expectTypeOf(parsePort("1")).toEqualTypeOf<Result<number, string>>();
```
Use these for public library types and tricky generics.

## Integration tests
Keep them in `tests/integration/`. Use a disposable database (Testcontainers or a test schema), run migrations first, and clean up after each test. Keep them out of the default fast run if they are slow, for example with a separate `test:integration` script.

## Pitfalls
- Tests that pass because a mock returns whatever the assertion expects. Assert on behavior and outputs, not only on calls.
- Shared mutable state between tests, and order-dependent tests.
- Snapshot tests for large objects, which people approve without reading. Use explicit assertions.
- Forgetting `await` on `expect(...).resolves` or `.rejects`, so the assertion never runs.
- Coverage numbers treated as the goal. Look at which branches are untested on changed code.

For browser and end-to-end tests, see `test-automation`.
